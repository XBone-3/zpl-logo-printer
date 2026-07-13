import { NativeModules } from 'react-native';
import type { NativeWifiBridge } from '../types/NativeBridge';

/** Typed handle onto the "WifiModule" native module registered by
 * android/.../modules/WifiPackage.kt. */
export const WifiNativeModule = NativeModules.WifiModule as NativeWifiBridge;
