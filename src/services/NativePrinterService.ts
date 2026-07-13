import { PrinterNativeModule } from '../native/PrinterNativeModule';
import { encodeBase64 } from '../utils/base64';
import type { PrinterService } from './PrinterService';
import {
  PrinterState,
  type PrintResult,
  type Printer,
  type PrinterStatus,
} from '../types/Printer';
import type { NativePrinterDescriptor } from '../types/NativeBridge';

const DEFAULT_TIMEOUT_MS = 10000;

function toPrinter(descriptor: NativePrinterDescriptor): Printer {
  return {
    id: descriptor.address,
    name: descriptor.name,
    connectionType: descriptor.connectionType,
    address: descriptor.address,
    signalStrength: descriptor.signalStrength,
  };
}

function toPrinterState(state: string): PrinterState {
  const knownStates: string[] = Object.values(PrinterState);
  return knownStates.includes(state)
    ? (state as PrinterState)
    : PrinterState.Offline;
}

/** PrinterService backed by the native Zebra Link-OS bridge (see
 * src/native/PrinterNativeModule.ts). Every call currently rejects with
 * E_SDK_NOT_CONFIGURED until the native TODOs are wired to the real SDK. */
export class NativePrinterService implements PrinterService {
  async discoverPrinters(): Promise<Printer[]> {
    const descriptors =
      await PrinterNativeModule.discoverPrinters(DEFAULT_TIMEOUT_MS);
    return descriptors.map(toPrinter);
  }

  async connect(printer: Printer): Promise<void> {
    await PrinterNativeModule.connect(printer.address, DEFAULT_TIMEOUT_MS);
  }

  async disconnect(): Promise<void> {
    await PrinterNativeModule.disconnect();
  }

  async print(data: Uint8Array): Promise<PrintResult> {
    return PrinterNativeModule.print(encodeBase64(data));
  }

  async getStatus(): Promise<PrinterStatus> {
    const payload = await PrinterNativeModule.getStatus();
    return {
      state: toPrinterState(payload.state),
      isReadyToPrint: payload.isReadyToPrint,
      batteryLevel: payload.batteryLevel,
      temperature: payload.temperature,
    };
  }

  async cancel(): Promise<void> {
    await PrinterNativeModule.cancel();
  }

  async pause(): Promise<void> {
    await PrinterNativeModule.pause();
  }

  async resume(): Promise<void> {
    await PrinterNativeModule.resume();
  }
}
