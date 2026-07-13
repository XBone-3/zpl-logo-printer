import { BluetoothNativeModule } from '../native/BluetoothNativeModule';
import { decodeBase64, encodeBase64 } from '../utils/base64';
import type { BluetoothService } from './BluetoothService';
import type { BluetoothDevice } from '../types/Printer';
import type { NativeBluetoothDevice } from '../types/NativeBridge';

const DEFAULT_SCAN_TIMEOUT_MS = 8000;
const DEFAULT_READ_TIMEOUT_MS = 2000;

function toBluetoothDevice(device: NativeBluetoothDevice): BluetoothDevice {
  return {
    id: device.id,
    name: device.name,
    address: device.address,
    paired: device.paired,
    rssi: device.rssi ?? undefined,
  };
}

/** BluetoothService backed by the native "BluetoothModule" (Android only -
 * see src/native/BluetoothNativeModule.ts). Talks directly to the platform
 * Bluetooth Classic APIs, independent of the Zebra SDK bridge. */
export class AndroidBluetoothService implements BluetoothService {
  async isEnabled(): Promise<boolean> {
    return BluetoothNativeModule.isEnabled();
  }

  async requestEnable(): Promise<boolean> {
    return BluetoothNativeModule.requestEnable();
  }

  async scan(timeoutMs: number = DEFAULT_SCAN_TIMEOUT_MS): Promise<BluetoothDevice[]> {
    const devices = await BluetoothNativeModule.scan(timeoutMs);
    return devices.map(toBluetoothDevice);
  }

  async stopScan(): Promise<void> {
    await BluetoothNativeModule.stopScan();
  }

  async pair(device: BluetoothDevice): Promise<void> {
    await BluetoothNativeModule.pair(device.address);
  }

  async connect(device: BluetoothDevice): Promise<void> {
    await BluetoothNativeModule.connect(device.address);
  }

  async disconnect(): Promise<void> {
    await BluetoothNativeModule.disconnect();
  }

  async write(data: Uint8Array): Promise<void> {
    await BluetoothNativeModule.write(encodeBase64(data));
  }

  async writeAndRead(
    data: Uint8Array,
    timeoutMs: number = DEFAULT_READ_TIMEOUT_MS,
  ): Promise<Uint8Array> {
    const response = await BluetoothNativeModule.writeAndRead(
      encodeBase64(data),
      timeoutMs,
    );
    return decodeBase64(response);
  }
}
