import { NetworkWifiService } from '../../src/services/NetworkWifiService';
import { WifiNativeModule } from '../../src/native/WifiNativeModule';

jest.mock('../../src/native/WifiNativeModule', () => ({
  WifiNativeModule: {
    discover: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    write: jest.fn(),
    writeAndRead: jest.fn(),
  },
}));

const mockBridge = WifiNativeModule as jest.Mocked<typeof WifiNativeModule>;

describe('NetworkWifiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('discovers targets on the default RAW printing port', async () => {
    mockBridge.discover.mockResolvedValue([
      { ipAddress: '192.168.1.50', port: 9100 },
    ]);
    const service = new NetworkWifiService();

    const targets = await service.discover(4000);

    expect(mockBridge.discover).toHaveBeenCalledWith(4000, 9100);
    expect(targets).toEqual([{ ipAddress: '192.168.1.50', port: 9100 }]);
  });

  it('connects using the target ip and port', async () => {
    const service = new NetworkWifiService();

    await service.connect({ ipAddress: '192.168.1.50', port: 9100 });

    expect(mockBridge.connect).toHaveBeenCalledWith(
      '192.168.1.50',
      9100,
      expect.any(Number),
    );
  });

  it('base64-encodes data before writing to the bridge', async () => {
    const service = new NetworkWifiService();

    await service.write(new Uint8Array([94, 88, 65])); // "^XA"

    expect(mockBridge.write).toHaveBeenCalledWith('XlhB');
  });

  it('delegates disconnect to the bridge', async () => {
    const service = new NetworkWifiService();

    await service.disconnect();

    expect(mockBridge.disconnect).toHaveBeenCalledTimes(1);
  });

  it('base64-encodes the query and decodes the response for writeAndRead', async () => {
    mockBridge.writeAndRead.mockResolvedValue('XlhB'); // "^XA"
    const service = new NetworkWifiService();

    const response = await service.writeAndRead(new Uint8Array([1]), 1500);

    expect(mockBridge.writeAndRead).toHaveBeenCalledWith('AQ==', 1500);
    expect(Array.from(response)).toEqual([94, 88, 65]);
  });

  it('returns an empty buffer when writeAndRead times out', async () => {
    mockBridge.writeAndRead.mockResolvedValue('');
    const service = new NetworkWifiService();

    const response = await service.writeAndRead(new Uint8Array([1]));

    expect(response.length).toBe(0);
  });
});
