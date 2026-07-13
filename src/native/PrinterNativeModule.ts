import { NativeModules } from 'react-native';
import type { NativePrinterBridge } from '../types/NativeBridge';

/** Typed handle onto the "PrinterServiceModule" native module registered by
 * android/.../modules/PrinterPackage.kt and ios/.../Modules/PrinterBridge.m. */
export const PrinterNativeModule =
  NativeModules.PrinterServiceModule as NativePrinterBridge;
