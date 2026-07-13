import type { BluetoothDevice } from '../types/Printer';

/**
 * Bluetooth Classic discovery/pairing/transport, used by the Phase 6
 * printer discovery UI and by Bluetooth-backed PrinterService
 * implementations to move bytes to a paired printer.
 */
export interface BluetoothService {
  isEnabled(): Promise<boolean>;
  requestEnable(): Promise<boolean>;
  scan(timeoutMs?: number): Promise<BluetoothDevice[]>;
  stopScan(): Promise<void>;
  pair(device: BluetoothDevice): Promise<void>;
  connect(device: BluetoothDevice): Promise<void>;
  disconnect(): Promise<void>;
  write(data: Uint8Array): Promise<void>;
  /** Writes data, then waits up to timeoutMs for a reply. Resolves with an
   * empty buffer if nothing arrives in time. Used for status queries. */
  writeAndRead(data: Uint8Array, timeoutMs?: number): Promise<Uint8Array>;
}
