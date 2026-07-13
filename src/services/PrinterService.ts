import type { PrintResult, Printer, PrinterStatus } from '../types/Printer';

/**
 * Platform-agnostic printer control surface. Bluetooth- and WiFi-backed
 * implementations, plus the native Zebra Link-OS bridge added in Phase 5,
 * all conform to this interface so the rest of the app never branches on
 * transport or platform.
 */
export interface PrinterService {
  discoverPrinters(): Promise<Printer[]>;
  connect(printer: Printer): Promise<void>;
  disconnect(): Promise<void>;
  /** data: raw ZPL bytes to send to the connected printer. */
  print(data: Uint8Array): Promise<PrintResult>;
  getStatus(): Promise<PrinterStatus>;
  cancel(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
}
