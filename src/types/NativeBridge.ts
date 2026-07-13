/**
 * Contract the Phase 5 native modules (Android Kotlin / iOS Swift) must
 * implement. Native bridge methods stick to primitives - addresses and
 * timeouts as strings/numbers, ZPL payloads as base64 - since that is what
 * survives the bridge safely regardless of old vs. new architecture.
 * `PrinterService` implementations wrap this into the richer, typed
 * `Printer`/`PrintResult`/`PrinterStatus` shapes used by the rest of the app.
 */

export interface NativePrinterDescriptor {
  address: string;
  name: string;
  connectionType: 'bluetooth' | 'wifi';
  signalStrength?: number;
}

export interface NativePrintResult {
  success: boolean;
  jobId: string;
  error?: string;
}

export interface NativeStatusPayload {
  state: string;
  isReadyToPrint: boolean;
  batteryLevel?: number;
  temperature?: number;
}

export interface NativePrinterBridge {
  discoverPrinters(timeoutMs: number): Promise<NativePrinterDescriptor[]>;
  connect(address: string, timeoutMs: number): Promise<void>;
  disconnect(): Promise<void>;
  /** zplBase64: base64-encoded ZPL byte payload. */
  print(zplBase64: string): Promise<NativePrintResult>;
  getStatus(): Promise<NativeStatusPayload>;
  cancel(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
}

/**
 * Contract for the "BluetoothModule" native module (Android only so far -
 * see android/.../modules/BluetoothModule.kt). Talks directly to the
 * platform Bluetooth Classic (SPP) APIs, independent of the Zebra SDK
 * bridge above, since Zebra printers accept raw ZPL over a standard
 * RFCOMM socket.
 */
export interface NativeBluetoothDevice {
  id: string;
  address: string;
  name: string;
  paired: boolean;
  rssi: number | null;
}

export interface NativeBluetoothBridge {
  isEnabled(): Promise<boolean>;
  requestEnable(): Promise<boolean>;
  scan(timeoutMs: number): Promise<NativeBluetoothDevice[]>;
  stopScan(): Promise<void>;
  pair(address: string): Promise<void>;
  connect(address: string): Promise<void>;
  disconnect(): Promise<void>;
  /** base64Data: base64-encoded bytes to write to the connected socket. */
  write(base64Data: string): Promise<void>;
  /** Writes base64Data, then waits up to timeoutMs for a reply. Resolves
   * with an empty string if nothing arrives in time. Used for status
   * queries (e.g. the ZPL ~HS command), not for print data. */
  writeAndRead(base64Data: string, timeoutMs: number): Promise<string>;
}

/**
 * Contract for the "WifiModule" native module (Android only so far - see
 * android/.../modules/WifiModule.kt). Raw TCP sockets, independent of the
 * Zebra SDK bridge, since Zebra network printers accept ZPL directly on a
 * raw socket (commonly port 9100).
 */
export interface NativeWifiTarget {
  ipAddress: string;
  port: number;
}

export interface NativeWifiBridge {
  discover(timeoutMs: number, port: number): Promise<NativeWifiTarget[]>;
  connect(ipAddress: string, port: number, timeoutMs: number): Promise<void>;
  disconnect(): Promise<void>;
  /** base64Data: base64-encoded bytes to write to the connected socket. */
  write(base64Data: string): Promise<void>;
  /** Writes base64Data, then waits up to timeoutMs for a reply. Resolves
   * with an empty string if nothing arrives in time. Used for status
   * queries (e.g. the ZPL ~HS command), not for print data. */
  writeAndRead(base64Data: string, timeoutMs: number): Promise<string>;
}
