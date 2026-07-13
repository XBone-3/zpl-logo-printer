export type PrinterConnectionType = 'bluetooth' | 'wifi';

export interface Printer {
  id: string;
  name: string;
  connectionType: PrinterConnectionType;
  /** Bluetooth MAC address, or "host:port" for WiFi. */
  address: string;
  /** Bluetooth signal strength in dBm, when known. */
  signalStrength?: number;
}

export enum PrinterState {
  Offline = 'offline',
  Ready = 'ready',
  Printing = 'printing',
  Paused = 'paused',
  PaperOut = 'paper_out',
  RibbonOut = 'ribbon_out',
  HeadOpen = 'head_open',
  TemperatureAlert = 'temperature_alert',
  /** The printer didn't respond to a status query - per the ZPL host
   * status protocol, this happens specifically when it's in one of
   * PaperOut/RibbonOut/HeadOpen/TemperatureAlert/RewinderFull, but a raw
   * socket connection can't reliably tell which without the proprietary
   * Zebra SDK. Surfaced as one composite "needs attention" state rather
   * than guessing a specific cause. */
  NeedsAttention = 'needs_attention',
}

export interface PrinterStatus {
  state: PrinterState;
  isReadyToPrint: boolean;
  /** 0-100, when the connected printer reports battery level. */
  batteryLevel?: number;
  /** Degrees Celsius, when the connected printer reports head temperature. */
  temperature?: number;
}

export interface PrintResult {
  success: boolean;
  jobId: string;
  error?: string;
}

export interface BluetoothDevice {
  id: string;
  name: string;
  address: string;
  rssi?: number;
  paired: boolean;
}

export interface WifiPrinterTarget {
  ipAddress: string;
  port: number;
}
