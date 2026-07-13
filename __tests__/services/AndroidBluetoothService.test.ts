import { AndroidBluetoothService } from '../../src/services/AndroidBluetoothService';
import { BluetoothNativeModule } from '../../src/native/BluetoothNativeModule';

jest.mock('../../src/native/BluetoothNativeModule', () => ({
  BluetoothNativeModule: {
    isEnabled: jest.fn(),
    requestEnable: jest.fn(),
    scan: jest.fn(),
    stopScan: jest.fn(),
    pair: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    write: jest.fn(),
    writeAndRead: jest.fn(),
  },
}));

const mockBridge = BluetoothNativeModule as jest.Mocked<typeof BluetoothNativeModule>;

describe('AndroidBluetoothService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('reports Bluetooth enabled state from the bridge', async () => {
    mockBridge.isEnabled.mockResolvedValue(true);
    const service = new AndroidBluetoothService();

    await expect(service.isEnabled()).resolves.toBe(true);
  });

  it('maps discovered native devices to BluetoothDevice objects', async () => {
    mockBridge.scan.mockResolvedValue([
      {
        id: '00:11:22:33:44:55',
        address: '00:11:22:33:44:55',
        name: 'Zebra ZD420',
        paired: false,
        rssi: -42,
      },
      {
        id: '66:77:88:99:AA:BB',
        address: '66:77:88:99:AA:BB',
        name: 'Zebra ZD420',
        paired: true,
        rssi: null,
      },
    ]);
    const service = new AndroidBluetoothService();

    const devices = await service.scan(5000);

    expect(mockBridge.scan).toHaveBeenCalledWith(5000);
    expect(devices).toEqual([
      {
        id: '00:11:22:33:44:55',
        name: 'Zebra ZD420',
        address: '00:11:22:33:44:55',
        paired: false,
        rssi: -42,
      },
      {
        id: '66:77:88:99:AA:BB',
        name: 'Zebra ZD420',
        address: '66:77:88:99:AA:BB',
        paired: true,
        rssi: undefined,
      },
    ]);
  });

  it('pairs and connects using the device address', async () => {
    const service = new AndroidBluetoothService();
    const device = {
      id: '1',
      name: 'Zebra',
      address: '00:11:22:33:44:55',
      paired: false,
    };

    await service.pair(device);
    await service.connect(device);

    expect(mockBridge.pair).toHaveBeenCalledWith('00:11:22:33:44:55');
    expect(mockBridge.connect).toHaveBeenCalledWith('00:11:22:33:44:55');
  });

  it('base64-encodes data before writing to the bridge', async () => {
    const service = new AndroidBluetoothService();

    await service.write(new Uint8Array([94, 88, 65])); // "^XA"

    expect(mockBridge.write).toHaveBeenCalledWith('XlhB');
  });

  it('delegates stopScan and disconnect to the bridge', async () => {
    const service = new AndroidBluetoothService();

    await service.stopScan();
    await service.disconnect();

    expect(mockBridge.stopScan).toHaveBeenCalledTimes(1);
    expect(mockBridge.disconnect).toHaveBeenCalledTimes(1);
  });

  it('base64-encodes the query and decodes the response for writeAndRead', async () => {
    mockBridge.writeAndRead.mockResolvedValue('XlhB'); // "^XA"
    const service = new AndroidBluetoothService();

    const response = await service.writeAndRead(new Uint8Array([1]), 1500);

    expect(mockBridge.writeAndRead).toHaveBeenCalledWith('AQ==', 1500);
    expect(Array.from(response)).toEqual([94, 88, 65]);
  });

  it('returns an empty buffer when writeAndRead times out', async () => {
    mockBridge.writeAndRead.mockResolvedValue('');
    const service = new AndroidBluetoothService();

    const response = await service.writeAndRead(new Uint8Array([1]));

    expect(response.length).toBe(0);
  });
});
