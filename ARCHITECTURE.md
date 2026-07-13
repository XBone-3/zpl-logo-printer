# Architecture

## Layers

```
features/*.tsx (screens)          UI only — layout, styling, wiring hooks to components
       │
features/*/use*.ts, hooks/*.ts    React state glue — calls services, exposes state+actions
       │
services/*.ts                     Framework-agnostic business logic (pure where possible)
       │
native/*.ts  ──────────────────►  android/.../modules/*.kt  (native modules)
```

Components never call services directly — they go through a hook. Hooks
never touch AsyncStorage, sockets, or Skia directly — they call a service.
This keeps the UI layer thin and the logic layer testable without
React Testing Library (see [Testing](#testing) below).

## Navigation: a custom tab bar, not a library

The app has four pages — Print, Printers, History, Settings — behind a
bottom tab bar (`src/navigation/AppTabBar.tsx`, `src/navigation/types.ts`).
There's no React Navigation or similar; `App.tsx` just tracks
`activeTab: AppTab` in state and conditionally shows one page's tree.

Two things about how that's wired matter enough to call out:

1. **All four pages stay mounted; visibility is toggled with
   `display: 'none'`, not conditional rendering.** An earlier version
   unmounted inactive tabs. That broke Reprint: `ImageProcessorPanel` syncs
   its internal processed-image state up to `App.tsx` via an effect that
   fires on mount, and remounting it every time the user switched to the
   Print tab clobbered a freshly-set reprint image with `null`. Keeping
   all four trees mounted avoids that whole class of remount-timing bug,
   and as a side effect preserves each page's own local state (search
   text, discovered printers, scroll position) across tab switches.

2. **`usePrinterDiscovery()` is called once in `App.tsx`, not inside
   `PrinterList`.** The hook's auto-reconnect-to-last-used-printer effect
   only runs on mount. If `PrinterList` owned the hook, a user who opens
   the app and stays on the (default) Print tab would never trigger
   auto-reconnect. Lifting the hook to `App.tsx` and passing its state/
   actions into `PrinterList` as props fixes that and means printer
   status is available on the Print tab without visiting Printers.

## State management: lifted state + callback props, no Context/Redux

Cross-page state (`pickedImage`, `processedImage`, printer discovery
state, `isPrinting`, history refresh signal) lives in `App.tsx` and flows
down as props; children report changes back up via optional callback
props (`onImageChange`, `onProcessed`, `onConnectedPrinterChange`, …).
There's no global store — the app is small enough that prop-drilling one
level from `App.tsx` is simpler than introducing Context or Redux, and it
keeps every component's data dependencies explicit in its props.

Feature-local state (a settings form's in-progress edits, a search box)
stays inside that feature's own hook.

## Image processing pipeline

`src/services/ImageProcessingService.ts`, using `@shopify/react-native-skia`:

1. Decode the source image (`Skia.Image.MakeImageFromEncoded`)
2. Rotate 0/90/180/270° if requested (offscreen canvas)
3. Fit to the label canvas — contain, centered within the margin-reduced
   drawable area. The actual geometry (canvas size, draw rect, margins,
   scaling) is computed by `src/utils/labelLayout.ts`, a pure function
   with no Skia dependency, specifically so it can be unit tested
   directly
4. Convert to grayscale, then binarize — either Floyd-Steinberg
   error-diffusion dithering or a hard threshold
   (`src/utils/pixelOps.ts`, also pure/dependency-free for the same
   testability reason)
5. Pack the bitmap to 1bpp MSB-first, row-padded to a byte
   (`src/utils/bitmap.ts`) — this is the exact layout ZPL's `^GFA` field
   expects
6. Encode a PNG preview from the *full-resolution* processed image for
   on-screen display

Note: an earlier attempt to downscale the preview before PNG-encoding it
(to save CPU/memory, since it's only ever shown at ≤400px) caused a
full JS-thread freeze on at least one physical device when allocating a
third offscreen Skia surface within one `processImage()` call. That
change was reverted; the preview is encoded at full label resolution.
Floyd-Steinberg dithering itself is a plain JS nested loop over every
output pixel and is measurably slow (~18s for a full-resolution camera
photo on a mid-range device) — a known, currently-unaddressed
performance gap, not a regression.

## Printer transport: bypassing the Zebra SDK

Zebra's Link-OS SDK is a proprietary binary not available in this
environment. Rather than block on it, printing goes over two
platform-native transports that don't need it, since Zebra printers
accept raw ZPL directly:

- **Bluetooth Classic (SPP/RFCOMM)** — `BluetoothModule.kt` /
  `AndroidBluetoothService.ts`
- **WiFi (raw TCP, port 9100 by default)** — `WifiModule.kt` /
  `NetworkWifiService.ts`

Both implement the same `PrinterService` interface
(`src/services/PrinterService.ts`), alongside a `MockPrinterService` used
in tests. `src/services/transports.ts` exports **singleton** instances of
both — discovery (which opens the connection) and printing (which writes
to it) must share the same live socket, since each native module holds
exactly one active connection.

A third module, `PrinterServiceModule.kt`, is scaffolded to bridge the
real Zebra Link-OS SDK once it's available (every method is wired up but
rejects with `E_SDK_NOT_CONFIGURED` today) — see
[NATIVE_BRIDGE.md](NATIVE_BRIDGE.md).

## ZPL generation

`src/services/ZplGenerator.ts` builds a deterministic ZPL document from a
`{ width, height, bitmap }` payload:

- `^GFA` graphics field, with Zebra's actual ASCII run-length compression
  scheme (repeat-count letters `G`–`Y` for 1–19, `g`–`z` for 20–400 in
  steps of 20), not a generic compressor
- Optional printer settings (all opt-in, so omitting them reproduces the
  exact same output as before they existed — see the `ZplGenerator.test.ts`
  determinism tests): `~SD` (darkness, an immediate command emitted
  *before* `^XA` rather than inside the label block), `^PR` (speed),
  `^POI`/`^PON` (orientation)

Same input always produces byte-identical output — verified by tests, and
relied on for reprint (the exact bitmap from a history entry, plus the
darkness/speed/orientation that were active for that entry's settings
snapshot, regenerate the same label).

## Persistence: AsyncStorage, not SQLite

CLAUDE.md's original plan for print history mentions SQLite/Realm.
Everything persisted in this app — saved printers, print settings, print
history — instead uses `@react-native-async-storage/async-storage` with a
small `getX`/`saveX` service per concern
(`SavedPrinterStore.ts`, `SettingsStore.ts`, `HistoryStore.ts`), each a
JSON blob under a namespaced key. Reasoning: the data is small, doesn't
need relational queries, and this avoids a new native dependency when the
existing storage mechanism already covers it. History is capped at 20
entries (each embeds a base64 bitmap for reprint), evicting oldest first,
to keep that JSON blob bounded.

## Testing

React Testing Library isn't part of this project's dependencies, so
components aren't unit-tested directly — `__tests__/App.test.tsx` is a
single smoke test (renders without throwing). Everything else is tested
by extracting the actual logic into small, dependency-free functions and
testing *those*:

- `pixelOps.ts` (grayscale/threshold/dither), `labelLayout.ts` (margin/
  scaling geometry) — extracted out of the Skia-dependent
  `ImageProcessingService.ts`
- `PermissionsService.ts` — extracted out of the React-hook
  `usePermissions.ts`
- `PrintQueueRunner.ts`, `PrinterStatusService.ts` — the copy-loop and
  status-polling logic behind `usePrinting.ts` / `usePrinterStatus.ts`
- `ZplGenerator.ts`, `*Store.ts` files, `NativePrinterService.ts`,
  `AndroidBluetoothService.ts`, `NetworkWifiService.ts` — already
  framework-agnostic

When adding a feature that needs new logic, prefer writing it as a plain
function in `services/` or `utils/` and calling it from a thin hook,
rather than putting the logic inside the hook or component directly.

## Performance notes

- All seven top-level feature components are wrapped in `React.memo`;
  `App.tsx` passes stable callback references (state setters, or
  `useCallback`-wrapped handlers) so this actually prevents re-renders
  when unrelated state changes elsewhere in the tree.
- Native Bluetooth/WiFi writes run off the main/UI thread on a dedicated
  executor per module, as a single `outputStream.write(bytes)` call (not
  manually chunked) over a persistent, reused socket.
- Known gap: Floyd-Steinberg dithering (see [Image processing
  pipeline](#image-processing-pipeline) above) is slow for large source
  images. Not yet addressed.
