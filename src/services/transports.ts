import { AndroidBluetoothService } from './AndroidBluetoothService';
import { NetworkWifiService } from './NetworkWifiService';

/** Shared transport singletons. Both the underlying native modules
 * (BluetoothModule.kt, WifiModule.kt) hold a single active socket each, so
 * the discovery feature (which opens the connection) and the printing
 * feature (which writes to it) must share these same instances rather than
 * each creating their own. */
export const bluetoothService = new AndroidBluetoothService();
export const wifiService = new NetworkWifiService();
