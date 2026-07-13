import { NativeModules } from 'react-native';
import type { NativeBluetoothBridge } from '../types/NativeBridge';

/** Typed handle onto the "BluetoothModule" native module registered by
 * android/.../modules/BluetoothPackage.kt. */
export const BluetoothNativeModule =
  NativeModules.BluetoothModule as NativeBluetoothBridge;
