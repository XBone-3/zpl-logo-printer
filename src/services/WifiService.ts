import type { WifiPrinterTarget } from '../types/Printer';

/**
 * WiFi discovery/transport, used by the Phase 7 printer discovery UI and by
 * WiFi-backed PrinterService implementations to move bytes to a printer
 * over a raw socket connection.
 */
export interface WifiService {
  discover(timeoutMs?: number): Promise<WifiPrinterTarget[]>;
  connect(target: WifiPrinterTarget): Promise<void>;
  disconnect(): Promise<void>;
  write(data: Uint8Array): Promise<void>;
  /** Writes data, then waits up to timeoutMs for a reply. Resolves with an
   * empty buffer if nothing arrives in time. Used for status queries. */
  writeAndRead(data: Uint8Array, timeoutMs?: number): Promise<Uint8Array>;
}
