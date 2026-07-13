# Troubleshooting

## Build / dev server

| Issue | Solution |
|---|---|
| Port 8081 already in use | `npm start -- --port 8082`, or find and kill the process holding 8081 |
| "Unable to load script" red screen on launch | Metro isn't reachable. Confirm it's running (`curl http://localhost:8081/status` should return `200`), then `adb reverse tcp:8081 tcp:8081` and reload (shake / <kbd>Ctrl</kbd>+<kbd>M</kbd> → Reload, or `adb shell input keyevent 82` to open the dev menu) |
| Build cache seems stale / weird errors after pulling changes | `cd android && .\gradlew.bat clean`, then rebuild |
| `gradlew.bat`/`gradlew` "is not recognized" when run via `npm run build:apk` (Windows) | This machine has `NoDefaultCurrentDirectoryInExePath` set, so `cmd.exe` won't find an executable in the current directory implicitly. Already worked around in `package.json` via `.\gradlew.bat`; if you hit this invoking Gradle some other way, add the `.\` prefix |
| Gradle hangs or runs out of memory | Increase JVM memory: `_JAVA_OPTIONS="-Xmx4g"` |
| Android resource errors | Check filenames — underscores only, no hyphens, in `android/app/src/main/res/` |
| TypeScript errors | `npx tsc --noEmit` to see all of them at once (faster than waiting for Metro to surface one at a time) |
| ESLint violations | `npm run lint` |
| Native module not found at runtime | Rebuild with `npm run android -- --verbose` and check the module's `ReactPackage` is actually registered in `MainApplication.kt` |

## Device / ADB

| Issue | Solution |
|---|---|
| Device not detected by `adb devices` | `adb kill-server && adb start-server` |
| `adb` mangles a path starting with `/sdcard/...` (Git Bash on Windows) | Prefix the command with `MSYS_NO_PATHCONV=1` |
| Need to run Gradle from PowerShell/CMD but the shell mangles the `.bat` invocation | Use PowerShell directly (`.\gradlew.bat ...`), not Git Bash, for Gradle — Git Bash has known issues invoking `.bat` files with arguments |
| Taps in an automated test/script land on the wrong element | Screenshot pixel coordinates and device pixel coordinates aren't 1:1 if the screenshot was displayed scaled down — get exact bounds with `adb shell uiautomator dump` and tap the computed center of the `bounds="[x1,y1][x2,y2]"` attribute instead of eyeballing a picture |
| Taps land on the wrong *app* | Some other foregrounded app/activity is intercepting them. Confirm focus first: `adb shell dumpsys window \| grep mCurrentFocus` |

## Bluetooth

| Issue | Solution |
|---|---|
| Bluetooth permission denied | Check `AndroidManifest.xml` has `BLUETOOTH_SCAN` and `BLUETOOTH_CONNECT` (this app's `minSdkVersion` is 31, so no legacy `BLUETOOTH`/location-permission fallback exists) — then check the runtime permission was actually granted, not just declared |
| Scan finds nothing | Confirm Bluetooth is on (`bluetoothEnabled` in the Printers tab) and the printer is discoverable/in pairing mode; already-paired printers should still appear from `getBondedDevices()` even without an active scan |
| Connect succeeds but writes fail immediately after | Another part of the app may be holding/just closed the same socket — Bluetooth and WiFi transports are shared singletons (`src/services/transports.ts`) specifically so discovery and printing use the same connection; check nothing else disconnected in between |

## WiFi printing

| Issue | Solution |
|---|---|
| Network scan finds nothing | Discovery only probes the device's own `/24` subnet on the given port (9100 by default) — printer must be on the same subnet; try "Connect by IP" with the printer's known address instead |
| Connects but nothing prints | Confirm the printer is actually listening on the port used (9100 is conventional but configurable per printer); some printers require the raw-socket print service enabled explicitly in their own network settings |

## Printer status shows "Needs Attention" but the printer looks fine

Expected in some cases — see
[PRINTER_COMPATIBILITY.md](PRINTER_COMPATIBILITY.md#printer-status-what-hs-can-and-cant-tell-us).
A Zebra printer sends **no reply at all** to the `~HS` status query when
it's in Paper Out, Ribbon Out, Head Open, Rewinder Full, *or* Head
Over-Temperature — the app can't currently distinguish which, and reports
all of them as the composite "Needs Attention" state without the
proprietary Zebra SDK.

## Image processing is slow

Known, not yet fixed — see
[ARCHITECTURE.md](ARCHITECTURE.md#image-processing-pipeline). A full
camera-resolution photo can take upwards of 15–20 seconds to dither on a
mid-range device. Using a smaller/pre-cropped source image, or the
"Threshold" mode instead of "Dither", is significantly faster if this
becomes a blocker.

## Manual device-testing workflow

Always verify on a physical device, not just an emulator — Bluetooth,
camera, and printer I/O don't behave the same way on an emulator.

```sh
adb devices                              # confirm the device is connected
adb shell getprop ro.build.version.sdk   # confirm API level (31+)
adb logcat                               # watch logs while testing
adb logcat -d -t 200 | grep -iE "error|exception|fatal"   # recent errors only
```

When testing a fresh code change: rebuild, `adb reverse tcp:8081
tcp:8081` if using a debug build, force-stop and relaunch
(`adb shell am force-stop com.zpllogoprinter && adb shell am start -n
com.zpllogoprinter/.MainActivity`) rather than relying on Fast Refresh
for anything touching native modules or app startup behavior.
