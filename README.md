# ZPL Logo Printer

A React Native (Android-primary) app for printing images to Zebra thermal
label printers. Pick or capture an image, process it into a 1-bit dithered
bitmap sized for a 4×6 (or 4×8) label, connect to a printer over Bluetooth
or WiFi, and print — with settings, print history, and reprint support.

## Features

- **Image input** — pick from the gallery, capture with the camera, or crop
- **Label processing** — resize/fit to label, grayscale, Floyd-Steinberg
  dithering or hard threshold, rotation, DPI selection (203/300)
- **Printer discovery** — Bluetooth Classic (SPP) scan/pair/connect, WiFi
  scan (local subnet) or manual IP, auto-reconnect to the last-used printer
- **ZPL generation** — deterministic `^GFA` graphics field with Zebra's
  ASCII run-length compression
- **Print settings** — darkness, speed, orientation, margins, scaling,
  label size, persisted across restarts
- **Print history** — thumbnail, printer, settings and status per job;
  reprint without reselecting the image; search/filter; cleanup
- **Printer status** — live polling (state, battery, temperature) while
  connected

See [CLAUDE.md](CLAUDE.md) for the full phase-by-phase development plan
this project follows, and the docs below for deeper technical detail:

- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and key decisions
- [NATIVE_BRIDGE.md](NATIVE_BRIDGE.md) — native module APIs
- [PRINTER_COMPATIBILITY.md](PRINTER_COMPATIBILITY.md) — tested printers, ZPL commands used
- [DEPLOYMENT.md](DEPLOYMENT.md) — building debug/release builds
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) — common issues and fixes

## Tech stack

- React Native 0.86, React 19, TypeScript (strict)
- `@shopify/react-native-skia` for image decoding/processing
- `@react-native-async-storage/async-storage` for persisted settings/history/saved printers
- `react-native-image-picker` / `react-native-image-crop-picker` for image input
- Kotlin native modules for Bluetooth Classic and raw-TCP WiFi transport (Android)
- Jest for unit tests, ESLint + Prettier for linting/formatting
- No navigation library — a small custom tab bar (see ARCHITECTURE.md)

## Prerequisites

- Node.js 22.11+, npm
- JDK 17, Android SDK (compileSdk 36 / targetSdk 36), Android Studio or
  just the command-line tools + a device/emulator on API 31+
- A Zebra printer for end-to-end testing (Bluetooth SPP or WiFi/port 9100);
  the app works without one for image processing and UI development

iOS native modules are not implemented yet (see NATIVE_BRIDGE.md) — Android
is the actively developed and tested platform.

## Getting started

```sh
npm install

# Start Metro (dev JS bundler)
npm start

# In a second terminal, build and install the debug app on a connected
# device/emulator (fetches JS from Metro at runtime)
npm run android
```

## Scripts

| Script | What it does |
|---|---|
| `npm start` | Starts the Metro bundler |
| `npm run android` | Builds and installs a **debug** build (needs Metro running) |
| `npm run ios` | Builds and installs on iOS (native modules not yet implemented) |
| `npm run build:apk` | Builds a **release** APK with the JS bundled in — installable on any device, no Metro needed. See [DEPLOYMENT.md](DEPLOYMENT.md) |
| `npm run build:apk:debug` | Builds a **debug** APK via Gradle directly (still needs Metro at runtime) |
| `npm test` | Runs the Jest test suite |
| `npm run lint` | Runs ESLint |

## Project structure

```
src/
├── features/           # One folder per screen/feature: component + hook(s)
│   ├── ImagePicker/
│   ├── ImageProcessor/
│   ├── PrinterDiscovery/
│   ├── PrinterStatus/
│   ├── Printing/        # Print queue + print history
│   └── Settings/
├── navigation/          # AppTab type + the bottom tab bar
├── services/            # Business logic: ZPL generation, image processing,
│                         # AsyncStorage-backed stores, printer transports
├── native/               # TypeScript wrappers around the native modules
├── hooks/               # Cross-feature hooks (permissions, printer status,
│                         # image pipeline)
├── types/               # Shared TypeScript types
└── utils/               # Dependency-free pure helpers (base64, bitmap
                          # packing, ASCII conversion, label layout, pixel ops)

android/app/src/main/java/com/zpllogoprinter/modules/
├── BluetoothModule.kt    # Bluetooth Classic (SPP) discovery/transport
├── WifiModule.kt         # Raw TCP discovery/transport
└── PrinterServiceModule.kt  # Zebra Link-OS SDK bridge (not yet configured)
```

## Testing

```sh
npm test
```

Unit tests focus on framework-agnostic logic — ZPL generation, image
pixel operations (grayscale/threshold/dithering), label layout math,
permission requests, the print queue runner, printer status parsing, and
the AsyncStorage-backed stores — rather than component rendering, since
React Testing Library isn't part of this project's dependency set. See
ARCHITECTURE.md for the pattern used to keep that logic testable.

## Manual verification

Always test on a physical Android device for anything touching
Bluetooth/WiFi, the camera, or printing — emulator behavior doesn't cover
these reliably. See TROUBLESHOOTING.md for device-testing tips (ADB, log
watching, etc).
