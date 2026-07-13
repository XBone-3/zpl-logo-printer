# Native Bridge

Android only, so far — iOS native modules aren't implemented yet (see
[iOS](#ios) at the bottom).

TypeScript contracts for all three modules live in
`src/types/NativeBridge.ts`. Bridge methods stick to primitives —
addresses/timeouts as strings/numbers, byte payloads as base64 strings —
since that's what survives the RN bridge safely on both the old and new
architecture. The `src/services/*.ts` layer wraps each native module into
the richer typed shapes (`Printer`, `PrintResult`, `PrinterStatus`) the
rest of the app uses; nothing outside `src/native/` and `src/services/`
talks to a native module directly.

## `BluetoothModule` — Bluetooth Classic (SPP)

`android/app/src/main/java/com/zpllogoprinter/modules/BluetoothModule.kt`
→ `src/native/BluetoothNativeModule.ts` →
`src/services/AndroidBluetoothService.ts`

Talks directly to Android's platform Bluetooth APIs — no Zebra SDK
needed, since Zebra printers accept raw ZPL over a standard RFCOMM
socket (UUID `00001101-0000-1000-8000-00805F9B34FB`, the standard SPP
UUID).

| Method | Signature | Notes |
|---|---|---|
| `isEnabled` | `(): Promise<boolean>` | |
| `requestEnable` | `(): Promise<boolean>` | Launches the system "turn on Bluetooth" dialog via `startActivityForResult`; resolves from `onActivityResult` |
| `scan` | `(timeoutMs: number): Promise<NativeBluetoothDevice[]>` | Seeds results with already-bonded devices, then listens for `ACTION_FOUND` for `timeoutMs` before resolving |
| `stopScan` | `(): Promise<void>` | |
| `pair` | `(address: string): Promise<void>` | Calls `device.createBond()`, resolves/rejects on `ACTION_BOND_STATE_CHANGED` |
| `connect` | `(address: string): Promise<void>` | Opens an RFCOMM socket and holds it as the single active connection |
| `disconnect` | `(): Promise<void>` | |
| `write` | `(base64Data: string): Promise<void>` | One `outputStream.write()` + `flush()` call for the whole payload |
| `writeAndRead` | `(base64Data: string, timeoutMs: number): Promise<string>` | Writes, then polls `InputStream.available()` up to `timeoutMs` (no blocking `read()`, since `BluetoothSocket` has no read timeout and a blocking read is uninterruptible without closing the connection). Used for `~HS` status queries, not print data — resolves `""` on timeout rather than rejecting |

All socket I/O runs on a dedicated single-thread `Executor`, off the
Android main thread.

Error codes: `E_NO_ADAPTER`, `E_NO_ACTIVITY`, `E_PERMISSION_DENIED`,
`E_INVALID_ADDRESS`, `E_PAIRING_FAILED`, `E_CONNECT_FAILED`,
`E_NOT_CONNECTED`, `E_WRITE_FAILED`.

Requires `BLUETOOTH_SCAN` (`neverForLocation`) and `BLUETOOTH_CONNECT`
runtime permissions (Android 12+/API 31+ granular model — this app's
`minSdkVersion` is 31, so there's no legacy `BLUETOOTH`/location-permission
fallback path).

## `WifiModule` — raw TCP

`android/app/src/main/java/com/zpllogoprinter/modules/WifiModule.kt` →
`src/native/WifiNativeModule.ts` → `src/services/NetworkWifiService.ts`

Zebra network printers listen for raw ZPL on a TCP socket (conventionally
port 9100), so this is a plain `java.net.Socket`, no SDK.

| Method | Signature | Notes |
|---|---|---|
| `discover` | `(timeoutMs: number, port: number): Promise<NativeWifiTarget[]>` | Derives the device's own `/24` subnet from its active interface, then probes `.1`–`.254` on `port` concurrently (32 at a time), collecting hosts that accept a connection within `timeoutMs` |
| `connect` | `(ipAddress: string, port: number, timeoutMs: number): Promise<void>` | |
| `disconnect` | `(): Promise<void>` | |
| `write` | `(base64Data: string): Promise<void>` | |
| `writeAndRead` | `(base64Data: string, timeoutMs: number): Promise<string>` | Sets `socket.soTimeout` for the read, restores the original timeout afterward. Resolves `""` on `SocketTimeoutException` |

All I/O runs on a dedicated single-thread `Executor`, off the main thread.
`discover` additionally uses a short-lived fixed thread pool (32 threads)
just for the parallel per-host connection probes.

Error codes: `E_DISCOVERY_FAILED`, `E_CONNECT_FAILED`, `E_NOT_CONNECTED`,
`E_WRITE_FAILED`.

Requires `INTERNET` permission (declared) — no location permission is
needed for this discovery approach, unlike `WifiManager`-based scanning.

## `PrinterServiceModule` — Zebra Link-OS SDK (not yet configured)

`android/app/src/main/java/com/zpllogoprinter/modules/PrinterServiceModule.kt`
→ `src/native/PrinterNativeModule.ts` → `src/services/NativePrinterService.ts`

Scaffolded to bridge Zebra's official Link-OS Android SDK, which is a
proprietary binary distributed from Zebra's developer portal and is
**not vendored into this project**. Every method below is registered and
callable from JavaScript today, but immediately rejects with
`E_SDK_NOT_CONFIGURED`:

| Method | Signature | Intended Zebra SDK call (TODO in source) |
|---|---|---|
| `discoverPrinters` | `(timeoutMs: number): Promise<NativePrinterDescriptor[]>` | `com.zebra.sdk.comm.BluetoothDiscoverer` / `NetworkDiscoverer` |
| `connect` | `(address: string, timeoutMs: number): Promise<void>` | Open a `com.zebra.sdk.comm.Connection` |
| `disconnect` | `(): Promise<void>` | Close the active `Connection` |
| `print` | `(zplBase64: string): Promise<NativePrintResult>` | `Connection.write` / `ZebraPrinter` API |
| `getStatus` | `(): Promise<NativeStatusPayload>` | `ZebraPrinter.currentStatus`, mapped to `NativeStatusPayload` |
| `cancel` / `pause` / `resume` | `(): Promise<void>` | Print-queue control on the connected printer |

**To enable it:** add `ZSDK_ANDROID_API.jar` to `android/app/libs`,
uncomment the dependency in `android/app/build.gradle`, and replace the
`TODO(zebra-sdk)` comments in `PrinterServiceModule.kt` with real
`com.zebra.sdk.*` calls. Nothing else in the app depends on this module —
printing and status queries currently go through `BluetoothModule`/
`WifiModule` and the `~HS` ZPL command instead (see
[PRINTER_COMPATIBILITY.md](PRINTER_COMPATIBILITY.md)).

## Registration

Each module is wrapped in a `ReactPackage` (`BluetoothPackage.kt`,
`WifiPackage.kt`, `PrinterPackage.kt`) and registered in
`MainApplication.kt`'s package list. Standard `ReactContextBaseJavaModule`
+ `@ReactMethod` pattern throughout — no TurboModule codegen spec, since
the New Architecture's interop layer runs these fine as legacy-style
native modules.

## iOS

Not implemented. The TypeScript contracts in `src/types/NativeBridge.ts`
are platform-agnostic by design, so an iOS implementation (Swift, in
`ios/zplLogoPrinter/Modules/` per CLAUDE.md's planned structure) can be
added later without changing any TypeScript above the `src/native/`
wrapper layer. No iOS build has been verified in this environment (no
Xcode/Mac available during development).
