---
name: zpl-logo-printer-instructions
description: "Use when working on the ZPL Logo Printer React Native project. Provides comprehensive guidance on architecture, native SDK integration, image processing, printer control, and feature implementation for Zebra thermal printer applications."
applyTo: ["**/*.tsx", "**/*.ts", "**/*.kt", "**/*.swift", "android/**/*.gradle", "ios/**/*.swift"]
---

# ZPL Logo Printer - Zebra Thermal Printer Application

## Project Overview

**ZPL Logo Printer** is a production-grade React Native application that enables users to upload images and print them onto Zebra 4×6 thermal labels.

**Core Mission**: Build an enterprise-quality thermal printer control application with robust image processing, cross-platform support, and official Zebra SDK integration.

### Target Platforms
- **Primary**: Android (production-ready feature set)
- **Secondary**: iOS (feature parity)
- **Distribution**: Play Store, XDA, enterprise deployments

### Core Capabilities
- Gallery image selection and camera capture
- Automatic image resizing and optimization for 4×6 thermal labels
- Image processing: resize, crop, rotate, grayscale, threshold, dithering (Floyd-Steinberg)
- Bluetooth and WiFi Zebra printer discovery
- Printer connection and status monitoring
- ZPL (Zebra Programming Language) generation
- Print queue and history management
- Printer profiles and saved connections

## Technology Stack

### Core
- **React Native**: Latest stable (0.86.0)
- **React**: 19.2.3
- **TypeScript**: Strict mode enabled
- **Language**: JavaScript/TypeScript for React, Kotlin for Android, Swift for iOS

### Android
- **minSdkVersion**: 31 (Android 12 - modern Bluetooth, permissions APIs)
- **compileSdkVersion**: 36 (Android 15)
- **targetSdkVersion**: 36
- **Build Tools**: 36.0.0
- **Gradle**: 9.3.1
- **Kotlin**: 2.1.20
- **NDK**: 27.1.12297006
- **Zebra SDK**: Link-OS native module (via Kotlin bridge)

### iOS
- **Deployment Target**: iOS 13+
- **Zebra SDK**: Link-OS Swift framework
- **Asset Management**: Xcode asset catalogs

### Runtime Environment
- **Node.js**: v24.10.0+
- **npm**: 11.6.1+
- **Dev Server**: Metro bundler (port 8081)

### Key Dependencies
- `react-native-safe-area-context@^5.5.2` - Safe area handling
- `react-native-image-picker` - Gallery and camera selection
- `react-native-image-crop-picker` - Image cropping
- Image processing library (sharp for Node, native for React Native)
- TypeScript, ESLint, Prettier, Jest, Babel (dev)

### Native Modules (To Be Added)
- Zebra Link-OS SDK (Android - Kotlin bridge)
- Zebra Link-OS SDK (iOS - Swift wrapper)
- Bluetooth classic communication layer
- WiFi discovery and connection utilities

## Project Structure

```
zpl-logo-printer/
├── android/
│   ├── app/src/main/
│   │   ├── java/com/zpllogoprinter/
│   │   │   ├── MainActivity.kt
│   │   │   ├── MainApplication.kt
│   │   │   ├── modules/
│   │   │   │   ├── PrinterServiceModule.kt      # Zebra SDK bridge
│   │   │   │   ├── BluetoothModule.kt           # BT discovery
│   │   │   │   └── ImageProcessingModule.kt     # Native image ops
│   │   │   └── services/
│   │   │       ├── PrinterService.kt
│   │   │       ├── BluetoothService.kt
│   │   │       └── ZplGenerator.kt
│   │   └── res/
│   └── build.gradle
├── ios/
│   ├── zplLogoPrinter/
│   │   ├── Modules/
│   │   │   ├── PrinterBridge.swift
│   │   │   ├── BluetoothBridge.swift
│   │   │   └── ImageProcessor.swift
│   │   └── Services/
│   │       ├── PrinterService.swift
│   │       ├── ZplGenerator.swift
│   │       └── BluetoothManager.swift
│   └── zplLogoPrinter.xcodeproj/
├── src/
│   ├── App.tsx                          # Root component
│   ├── features/
│   │   ├── ImagePicker/
│   │   │   ├── useImagePicker.ts
│   │   │   └── ImageSelector.tsx
│   │   ├── ImageProcessor/
│   │   │   ├── ImageProcessor.ts
│   │   │   ├── useImageResize.ts
│   │   │   └── useDithering.ts
│   │   ├── PrinterDiscovery/
│   │   │   ├── usePrinterDiscovery.ts
│   │   │   ├── PrinterList.tsx
│   │   │   └── PrinterConnection.ts
│   │   ├── Printing/
│   │   │   ├── usePrinting.ts
│   │   │   ├── PrintQueue.tsx
│   │   │   └── PrintHistory.tsx
│   │   └── Settings/
│   │       ├── useSettings.ts
│   │       └── SettingsScreen.tsx
│   ├── services/
│   │   ├── PrinterService.ts            # Abstract printer API
│   │   ├── ImageProcessingService.ts    # Image pipeline
│   │   ├── BluetoothService.ts          # BT discovery
│   │   └── ZplService.ts                # ZPL generation
│   ├── hooks/
│   │   ├── usePermissions.ts
│   │   ├── usePrinterStatus.ts
│   │   └── useImagePipeline.ts
│   ├── types/
│   │   ├── Printer.ts
│   │   ├── Image.ts
│   │   ├── PrintJob.ts
│   │   └── Settings.ts
│   ├── utils/
│   │   ├── zpl.ts
│   │   ├── dithering.ts
│   │   └── validation.ts
│   └── index.js                         # Entry point
├── __tests__/
│   ├── services/
│   │   └── PrinterService.test.ts
│   ├── utils/
│   │   └── zpl.test.ts
│   └── App.test.tsx
├── generateAssets.js
├── package.json
├── tsconfig.json
├── metro.config.js
└── app.json
```

## Development Phases

Follow these phases sequentially. Each phase must leave the repository in a working, buildable state.

### Phase 1: Project Setup ✅ CURRENT
**Goal**: Establish project foundation with latest React Native, TypeScript, ESLint, Prettier, navigation, and state management.

**Tasks**:
- ✅ Initialize React Native 0.86.0 with TypeScript
- ✅ Configure ESLint and Prettier
- ✅ Set up project folder structure
- ✅ Implement dark mode support
- ✅ Configure safe area handling
- ✅ Set minSdkVersion to 31
- ✅ Verify Android and iOS builds
- ✅ Deploy to physical device

**Verification**:
- Project builds without errors
- App launches on physical Android device
- TypeScript strict mode passes
- No ESLint violations

**Commit**: `feat: Phase 1 - Project setup and initialization`

---

### Phase 2: Image Selection
**Goal**: Implement gallery and camera access with permissions handling.

**Tasks**:
- Implement `useImagePicker` hook
- Create `ImageSelector` component
- Handle permissions (Android: READ_EXTERNAL_STORAGE, CAMERA; iOS: NSPhotoLibraryUsageDescription)
- Implement image preview
- Add crop functionality

**Verification**:
- Gallery picker works on both platforms
- Camera capture works on both platforms
- Permissions requested and handled correctly
- Image preview displays selected image
- Test on physical devices

**Commit**: `feat: Phase 2 - Image picker and camera integration`

---

### Phase 3: Image Processing
**Goal**: Implement image optimization for thermal labels.

**Tasks**:
- Create `ImageProcessor` service
- Implement resize to 4×6 aspect ratio
- Implement rotation
- Implement grayscale conversion
- Implement threshold filter
- Implement Floyd-Steinberg dithering
- Create DPI selection (203 DPI, 300 DPI)
- Add preview of processed image
- Implement `useImagePipeline` hook

**Image Processing Pipeline**:
1. Load original image
2. Resize to maintain 4×6 aspect ratio
3. Convert to grayscale
4. Apply threshold
5. Apply Floyd-Steinberg dithering for thermal printing
6. Optimize memory usage

**Verification**:
- Processed images match expected output
- Test with multiple image types (photo, screenshot, document)
- Verify dithering produces correct thermal printer patterns
- Performance: image processing < 2 seconds on mid-range device
- No memory leaks during processing

**Commit**: `feat: Phase 3 - Image processing pipeline`

---

### Phase 4: Printer Abstraction Layer
**Goal**: Create platform-agnostic printer interface.

**Tasks**:
- Create `PrinterService` abstract interface
- Create `BluetoothService` interface
- Create `WifiService` interface
- Define native bridge signatures
- Implement mock printer for testing
- Add unit tests

**Printer Service Interface**:
```typescript
interface PrinterService {
  discoverPrinters(): Promise<Printer[]>
  connect(printer: Printer): Promise<void>
  disconnect(): Promise<void>
  print(data: Buffer): Promise<PrintResult>
  getStatus(): Promise<PrinterStatus>
  cancel(): Promise<void>
  pause(): Promise<void>
  resume(): Promise<void>
}
```

**Verification**:
- All methods are properly typed
- Mock implementation works
- Unit tests pass
- TypeScript compilation succeeds

**Commit**: `feat: Phase 4 - Printer abstraction layer`

---

### Phase 5: Native Zebra SDK Integration
**Goal**: Bridge React Native to official Zebra Link-OS SDKs.

**Android (Kotlin)**:
- Create `PrinterServiceModule` (TurboModule)
- Bridge Zebra Link-OS SDK methods
- Implement connection management
- Add native error handling

**iOS (Swift)**:
- Create `PrinterBridge` native module
- Bridge Zebra Link-OS SDK methods
- Implement connection management
- Add native error handling

**Exposed Methods**:
- `discoverPrinters()` - Scan for nearby printers
- `connect(address, timeout)` - Connect to printer
- `disconnect()` - Close connection
- `print(zplData)` - Send ZPL to printer
- `getStatus()` - Query printer state
- `cancel()` - Cancel current print job
- `pause()` / `resume()` - Control print queue

**Verification**:
- Android build succeeds with Zebra SDK
- iOS build succeeds with Zebra SDK
- Native methods callable from JavaScript
- Type definitions available in TypeScript

**Commit**: `feat: Phase 5 - Native Zebra SDK integration (Android + iOS)`

---

### Phase 6: Bluetooth Printer Discovery
**Goal**: Implement Bluetooth pairing and discovery.

**Tasks**:
- Implement Bluetooth scanning
- Display discovered printers
- Handle pairing
- Implement connection retry logic
- Store saved printer connections
- Implement reconnection to last used printer

**Features**:
- Scan for Zebra printers
- Display list with signal strength
- Pair unpaired devices
- Store paired printers locally
- Auto-connect to previously used printer
- Handle Bluetooth permission requests

**Verification**:
- Test with actual Zebra printer
- Pairing flow works end-to-end
- Saved printers persist across app restarts
- Reconnection works after app restart
- Handle Bluetooth disabled/enabled states

**Commit**: `feat: Phase 6 - Bluetooth printer discovery and pairing`

---

### Phase 7: WiFi Printer Discovery
**Goal**: Implement WiFi-based printer connections.

**Tasks**:
- Implement manual IP address entry
- Implement WiFi printer discovery (if supported)
- Add connection testing
- Implement reconnection logic
- Store WiFi printer profiles

**Features**:
- Manual IP input form
- Network discovery for Zebra printers
- Connection validation
- Saved WiFi printers
- Timeout handling

**Verification**:
- Manual IP connection works
- Network discovery finds printers
- Connection persists
- Handles network changes

**Commit**: `feat: Phase 7 - WiFi printer discovery`

---

### Phase 8: ZPL Generator
**Goal**: Convert processed images to optimized ZPL format.

**Tasks**:
- Implement `ZplGenerator` service
- Support ^GFA (graphics field ASCII) format
- Implement compression algorithms
- Optimize memory usage
- Generate deterministic output
- Add unit tests

**Features**:
- Convert image buffer to ZPL
- Support compression for bandwidth efficiency
- Handle different DPI settings
- Optimize for thermal printer capabilities
- Ensure reproducible output (same input = same ZPL)

**ZPL Format**:
```
^XA
^PWd
^LL203
^LS0
^FT50,50^GFA,x,y,z,data^FS
^XZ
```

**Verification**:
- Generated ZPL matches test cases
- Compression reduces file size
- Unit tests pass
- Deterministic output verified

**Commit**: `feat: Phase 8 - ZPL generator and image encoding`

---

### Phase 9: Printing
**Goal**: Implement complete print workflow.

**Tasks**:
- Implement single print
- Add multiple copies support
- Implement print queue
- Add cancel/retry logic
- Create print progress tracking
- Implement error recovery

**Features**:
- Send processed image to printer
- Support batch printing
- Queue management
- Cancel in-progress prints
- Retry failed prints
- Display print status

**Verification**:
- Print a test image successfully
- Print multiple copies
- Cancel works mid-print
- Retry on connection loss
- Error messages display correctly

**Commit**: `feat: Phase 9 - Printing and print queue`

---

### Phase 10: Printer Status
**Goal**: Display real-time printer status.

**Tasks**:
- Implement status polling
- Display printer states: Ready, Printing, Paused, Offline, Paper Out, Ribbon Out, etc.
- Add battery monitoring (if available)
- Add temperature monitoring (if available)
- Create status UI component

**Monitored States**:
- Ready - Printer online and idle
- Printing - Print job in progress
- Paused - Print job paused
- Offline - Printer not responding
- Paper Out - Label media depleted
- Ribbon Out - Ribbon depleted
- Head Open - Print head open
- Temperature Alert - Thermal head temperature issue

**Verification**:
- Status updates in real-time
- Correct states displayed
- Temperature/battery shown when available
- Handles offline gracefully

**Commit**: `feat: Phase 10 - Printer status monitoring`

---

### Phase 11: Settings
**Goal**: User-configurable print parameters.

**Tasks**:
- Create settings service with persistence
- Implement settings UI
- Add print darkness control (1-15)
- Add print speed control
- Add rotation options
- Add margin configuration
- Add label size options
- Persist to device storage

**Settings Options**:
- Darkness: 0-15 (printer intensity)
- Speed: 1-14 (inches per second)
- Rotation: 0°, 90°, 180°, 270°
- Margins: Top, Bottom, Left, Right
- Scaling: 100-200%
- Label Size: 4×6, 4×8, etc.

**Verification**:
- Settings persist across app restarts
- Changes apply to next print
- UI updates reflect current settings
- Default values reasonable

**Commit**: `feat: Phase 11 - Print settings configuration`

---

### Phase 12: History
**Goal**: Track and manage print history.

**Tasks**:
- Create history storage (SQLite or realm)
- Store: timestamp, image, printer, settings, status
- Create history UI
- Implement reprint from history
- Add history search/filter
- Add history cleanup (old entries)

**History Data**:
- Date/time of print
- Image preview thumbnail
- Printer used
- Settings applied
- Print status (success/failed)
- Retry capability

**Verification**:
- History entries created after each print
- Reprint loads saved settings
- History persists across app sessions
- Old entries cleaned up appropriately

**Commit**: `feat: Phase 12 - Print history and reprint`

---

### Phase 13: Testing
**Goal**: Achieve high test coverage and reliability.

**Tasks**:
- Write unit tests for all services
- Write integration tests
- Mock printer tests
- Image processing validation tests
- ZPL generation tests
- Target 80%+ code coverage

**Test Coverage Areas**:
- Image processing (resize, dither, etc.)
- ZPL generation
- Printer service mocking
- Permission handling
- Error recovery
- State management

**Verification**:
- `npm test` passes 100%
- Code coverage > 80%
- No flaky tests
- All critical paths tested

**Commit**: `feat: Phase 13 - Comprehensive testing`

---

### Phase 14: Performance
**Goal**: Optimize for production use.

**Tasks**:
- Profile image processing
- Optimize Bluetooth communication
- Reduce memory footprint
- Implement background print jobs
- Optimize re-renders
- Measure before/after metrics

**Performance Targets**:
- App startup < 3 seconds
- Image processing < 2 seconds (on mid-range device)
- Bluetooth discovery < 10 seconds
- Print transmission < 5 seconds for 4×6 label
- Memory footprint < 200 MB
- Battery drain < 5% per 100 prints

**Verification**:
- Measure startup time
- Measure image processing time
- Monitor memory usage
- Test battery impact
- No ANRs (Application Not Responding)

**Commit**: `feat: Phase 14 - Performance optimization`

---

### Phase 15: Documentation
**Goal**: Complete project documentation.

**Tasks**:
- Write comprehensive README
- Create architecture diagrams
- Document native bridge APIs
- Create printer compatibility guide
- Write deployment guide
- Create troubleshooting guide
- Document all hooks and services

**Documentation**:
- README.md - Project overview, setup, usage
- ARCHITECTURE.md - System design, component organization
- NATIVE_BRIDGE.md - Native module APIs and protocols
- PRINTER_COMPATIBILITY.md - Tested printers and known issues
- DEPLOYMENT.md - Build for Play Store/App Store
- TROUBLESHOOTING.md - Common issues and solutions

**Verification**:
- README is comprehensive
- All public APIs documented
- Architecture clear to new developers
- Troubleshooting covers common issues

**Commit**: `docs: Phase 15 - Complete documentation`

---

## Development Guidelines

### Code Quality Standards

**TypeScript**:
- Strict mode enabled (`strict: true`)
- No `any` types - use explicit types or `unknown`
- Always type component props
- Files: `.tsx` for React, `.ts` for utilities
- Use interfaces for all public APIs

**React Patterns**:
- Use hooks exclusively (no class components unless required)
- Extract custom hooks for reusable logic
- Wrap components with `SafeAreaView`
- Use `useCallback` for event handlers
- Avoid unnecessary re-renders with `memo` and `useMemo`

**Architecture**:
- Service layer for business logic
- Custom hooks for cross-component logic
- Components for UI only
- Dependency injection for services
- No global mutable state
- SOLID principles (Single Responsibility, Open/Closed, Liskov, Interface Segregation, Dependency Inversion)

**Code Style**:
- ESLint configuration enforced
- Prettier formatting on save
- Max line length: 100 characters
- 2-space indentation
- Descriptive variable names
- No magic numbers (use constants)

**Testing**:
- Unit tests for all services
- Integration tests for workflows
- Mock external dependencies
- Jest for test framework
- Minimum 80% coverage for critical paths

### Commit Guidelines

Use conventional commits:
```
feat: Add user-facing feature
fix: Fix a bug
refactor: Code restructuring without behavior change
test: Add or update tests
docs: Documentation updates
chore: Build, dependencies, tooling
perf: Performance improvements
```

Always include:
- What changed
- Why it changed
- How to verify it works
- Reference to phase if applicable

Example:
```
feat: Phase 6 - Add Bluetooth printer pairing

- Implement Bluetooth scanning with signal strength display
- Add pairing flow for unpaired devices
- Store paired devices to SharedPreferences
- Implement reconnection to last-used printer
- Added unit tests for pairing logic

Tested on Samsung device running Android 15
```

### Error Handling

- Always handle errors gracefully
- Show user-friendly error messages
- Log errors for debugging
- Implement retry logic with exponential backoff
- Never swallow exceptions silently

### Performance Considerations

- Profile before and after optimizations
- Minimize re-renders
- Use lazy loading for large lists
- Optimize image processing on native layer
- Batch Bluetooth operations
- Implement timeouts for all network operations

## Building & Deployment

### Local Development

```bash
# Install dependencies
npm install

# Start Metro bundler
npm start

# Build for Android (requires connected device or emulator)
npm run android

# Build for iOS
npm run ios

# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format
```

### Rebuilding After Changes

- **Code changes**: Metro detects automatically
- **Asset changes**: `node generateAssets.js` then rebuild
- **Build cache issues**: `./gradlew clean` then rebuild
- **Full clean**: Delete `node_modules`, `android/build/`, then `npm install && npm run android`

### Physical Device Testing

```bash
# Verify device connected
adb devices

# Check Android version
adb shell getprop ro.build.version.sdk

# View logs
adb logcat

# Install APK manually
adb install path/to/app-debug.apk
```

## Testing Requirements

### Automated Testing
- Run `npm test` before commits
- Achieve 80%+ coverage on critical paths
- Mock all external dependencies
- Test error paths, not just happy paths

### Manual Device Testing

**Always test on physical Android device**:
- Connect device via USB with developer mode enabled
- Verify: `adb devices`
- Check API level: `adb shell getprop ro.build.version.sdk`
- Watch logs during testing: `adb logcat`
- Check for: crashes, exceptions, ANRs, native errors, memory issues
- Never assume app works - verify each feature manually

### Zebra Printer Testing

When printer is available:
1. Discover the printer via Bluetooth/WiFi
2. Connect successfully
3. Query and display printer status
4. Print a test label
5. Verify output quality
6. Test error conditions (paper out, disconnect, etc.)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Port 8081 in use | `npm start -- --port 8082` or kill process |
| Build cache stale | Run `./gradlew clean` |
| Android resource error | Check filenames - underscores only, no hyphens |
| Gradle hangs | Increase JVM memory: `_JAVA_OPTIONS="-Xmx4g"` |
| Device not detected | `adb kill-server && adb start-server` |
| Bluetooth permission denied | Check AndroidManifest.xml for all required permissions |
| Metro won't start | Delete `node_modules` and reinstall |
| TypeScript errors | Run `npm run lint` to see all violations |
| Native module not found | Run `npm run android` with `--verbose` flag |

## Important Rules

### Must Follow
1. **Never break the build** - Always verify builds before committing
2. **Never ignore errors** - Fix issues completely, no TODOs in production code
3. **Always test on device** - Never assume desktop emulator behavior matches physical device
4. **Always use TypeScript** - Strict mode, explicit types
5. **Always handle permissions** - Test on fresh device installation
6. **Always handle errors** - No silent failures
7. **Always commit working code** - Each commit must be deployable

### Never Do
- Commit with failing tests
- Use deprecated APIs
- Leave console.log() in production code
- Duplicate code - extract to utilities/hooks
- Global mutable state
- Synchronous operations on main thread
- Hardcoded values - use constants/config
- Ignore native build warnings
- Skip physical device testing

## Quality Assurance Checklist

Before each commit:
- [ ] TypeScript compilation succeeds
- [ ] ESLint passes with no violations
- [ ] All tests pass
- [ ] No `console.log()` or debug code
- [ ] Android build succeeds
- [ ] iOS build succeeds (when applicable)
- [ ] App launches on physical device
- [ ] Feature tested end-to-end on device
- [ ] No new console errors or warnings
- [ ] Commit message is clear and follows conventions

## Performance Targets

- **App startup**: < 3 seconds on mid-range Android device
- **Image processing**: < 2 seconds for 4×6 image
- **Printer discovery**: < 10 seconds for Bluetooth scan
- **Print transmission**: < 5 seconds for complete label
- **Memory usage**: < 200 MB baseline
- **Battery impact**: < 5% drain per 100 prints
- **APK size**: < 80 MB

## Contact & Support

- **Build Issues**: Check gradlew output, check Android SDK version
- **Permission Issues**: Verify AndroidManifest.xml, test on fresh device
- **Printer Issues**: Check device compatibility, verify Zebra SDK integration
- **Performance Issues**: Profile with Android Profiler, check for memory leaks
- **TypeScript Issues**: Enable strict mode, check tsconfig.json
