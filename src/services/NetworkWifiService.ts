import { WifiNativeModule } from '../native/WifiNativeModule';
import { decodeBase64, encodeBase64 } from '../utils/base64';
import type { WifiService } from './WifiService';
import type { WifiPrinterTarget } from '../types/Printer';

/** Standard "RAW"/JetDirect printing port most network printers, including
 * Zebra's, accept plain ZPL on without any vendor-specific protocol. */
export const DEFAULT_WIFI_PORT = 9100;
const DEFAULT_DISCOVER_TIMEOUT_MS = 6000;
const DEFAULT_CONNECT_TIMEOUT_MS = 5000;
const DEFAULT_READ_TIMEOUT_MS = 2000;

/** WifiService backed by the native "WifiModule" (Android only - see
 * src/native/WifiNativeModule.ts). Raw TCP sockets, independent of the
 * Zebra SDK bridge. */
export class NetworkWifiService implements WifiService {
  async discover(
    timeoutMs: number = DEFAULT_DISCOVER_TIMEOUT_MS,
  ): Promise<WifiPrinterTarget[]> {
    return WifiNativeModule.discover(timeoutMs, DEFAULT_WIFI_PORT);
  }

  async connect(target: WifiPrinterTarget): Promise<void> {
    await WifiNativeModule.connect(
      target.ipAddress,
      target.port,
      DEFAULT_CONNECT_TIMEOUT_MS,
    );
  }

  async disconnect(): Promise<void> {
    await WifiNativeModule.disconnect();
  }

  async write(data: Uint8Array): Promise<void> {
    await WifiNativeModule.write(encodeBase64(data));
  }

  async writeAndRead(
    data: Uint8Array,
    timeoutMs: number = DEFAULT_READ_TIMEOUT_MS,
  ): Promise<Uint8Array> {
    const response = await WifiNativeModule.writeAndRead(
      encodeBase64(data),
      timeoutMs,
    );
    return decodeBase64(response);
  }
}
