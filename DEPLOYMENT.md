# Deployment

Android only — see [NATIVE_BRIDGE.md](NATIVE_BRIDGE.md#ios) for iOS status.

`applicationId`: `com.zpllogoprinter` · `versionCode` 1 · `versionName` "1.0"
· `minSdkVersion` 31 · `targetSdkVersion`/`compileSdkVersion` 36
(`android/build.gradle`).

## Debug vs. release: what's the difference here

| | Debug (`npm run android`) | Release (`npm run build:apk`) |
|---|---|---|
| JS source | Fetched live from Metro at runtime | Bundled into the APK at build time (`createBundleReleaseJsAndAssets`) |
| Needs Metro/dev machine nearby | Yes | No — fully standalone |
| Signing | Debug keystore | Debug keystore (see [Signing](#signing) below) |
| Minification | No | `enableProguardInReleaseBuilds` (see `gradle.properties`) |
| Typical use | Local development, Fast Refresh | Sharing a build to another device for testing, or as a Play Store starting point |

## Building a release APK

```sh
npm run build:apk
```

Runs `gradlew assembleRelease`, which bundles the JS and produces:

```
android/app/build/outputs/apk/release/app-release.apk
```

That file is fully self-contained — copy it to any Android device
(minSdk 31+) with "install from unknown sources" allowed, or
`adb install -r app-release.apk`, and it runs without Metro, without
`adb reverse`, without the dev machine on the same network. Verified by
building, installing, removing all `adb reverse` port forwards, and
launching fresh.

A debug-signed release-config-free APK is also available via
`npm run build:apk:debug` (`gradlew assembleDebug`) if you want a
debug-behavior build without going through `npm run android`'s
install-and-launch flow — note this one still needs Metro at runtime.

### Windows note

The `build:apk`/`build:apk:debug` scripts invoke `.\gradlew.bat`
explicitly (not bare `gradlew.bat`). On a machine with Windows'
`NoDefaultCurrentDirectoryInExePath` restriction set, `cmd.exe` (npm's
default script shell on Windows) won't find an executable via implicit
current-directory lookup even after `cd android`, so the `.\` prefix is
required for the script to work portably across Windows machines.

## Signing

`android/app/build.gradle`'s `release` build type currently uses the
**same debug keystore** as debug builds:

```groovy
release {
    signingConfig signingConfigs.debug   // ⚠️ debug keystore
    minifyEnabled enableProguardInReleaseBuilds
    ...
}
```

This is fine for internal testing/sharing (which is what `build:apk` is
for today) but **must not** be used to publish anywhere users install from
an app store or update mechanism — a debug-signed app can't be
meaningfully updated/verified, and Google Play requires its own signing.

**Before any real distribution:**
1. Generate a production keystore (`keytool -genkeypair -v -keystore
   release.keystore -alias <alias> -keyalg RSA -keysize 2048 -validity
   10000`) and store it (and its passwords) outside version control.
2. Add a `signingConfigs.release` block referencing it (via
   `gradle.properties`/environment variables, not hardcoded), and point
   `buildTypes.release.signingConfig` at it instead of
   `signingConfigs.debug`.
3. Bump `versionCode` on every release build.

## APK size

The current release APK is **~115 MB**, well over CLAUDE.md's `<80MB`
target. The large majority of that is `@shopify/react-native-skia`'s
native libraries across all four ABIs (arm64-v8a, armeabi-v7a, x86,
x86_64). Not yet addressed — options worth investigating later:

- **ABI splits** (`splits { abi { ... } }` in `build.gradle`) — ships a
  per-architecture APK instead of one universal APK; the real device most
  users install on only needs one ABI's worth of native libs.
- **Android App Bundle (AAB)** instead of a universal APK — see
  [Publishing to Google Play](#publishing-to-google-play) below; the Play
  Store then serves per-device ABI-specific APKs automatically, which
  solves this without any app-side config beyond building an AAB.

## Publishing to Google Play

Not yet set up. At minimum, this would additionally need:

- A production keystore (see [Signing](#signing))
- An Android App Bundle instead of an APK: `gradlew bundleRelease`
  (produces `android/app/build/outputs/bundle/release/app-release.aab`) —
  no corresponding npm script exists yet
- A Play Console listing (store copy, screenshots, privacy policy,
  content rating, target audience declarations, etc.) — none of which
  exists yet, since this app hasn't been distributed anywhere so far
- Reviewing `android:usesCleartextTraffic` (currently a Gradle property
  placeholder, `${usesCleartextTraffic}`, needed since WiFi printer
  connections are plain unencrypted TCP) against Play's cleartext-traffic
  policy expectations

## Rebuilding after changes

- **JS/TS changes**: Metro/Fast Refresh picks these up automatically in
  debug builds; a release build must be rebuilt from scratch
  (`npm run build:apk`) since the JS is baked in
- **Native (Kotlin/Gradle) changes**: `cd android && .\gradlew.bat clean`
  then rebuild
- **Asset changes**: `node generateAssets.js` then rebuild
