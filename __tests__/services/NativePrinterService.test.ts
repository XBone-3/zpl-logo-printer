import { NativePrinterService } from '../../src/services/NativePrinterService';
import { PrinterNativeModule } from '../../src/native/PrinterNativeModule';
import { PrinterState } from '../../src/types/Printer';

jest.mock('../../src/native/PrinterNativeModule', () => ({
  PrinterNativeModule: {
    discoverPrinters: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    print: jest.fn(),
    getStatus: jest.fn(),
    cancel: jest.fn(),
    pause: jest.fn(),
    resume: jest.fn(),
  },
}));

const mockBridge = PrinterNativeModule as jest.Mocked<typeof PrinterNativeModule>;

describe('NativePrinterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps discovered native descriptors to Printer objects', async () => {
    mockBridge.discoverPrinters.mockResolvedValue([
      {
        address: '00:11:22:33:44:55',
        name: 'Zebra ZD420',
        connectionType: 'bluetooth',
        signalStrength: -40,
      },
    ]);
    const service = new NativePrinterService();

    const printers = await service.discoverPrinters();

    expect(mockBridge.discoverPrinters).toHaveBeenCalledWith(
      expect.any(Number),
    );
    expect(printers).toEqual([
      {
        id: '00:11:22:33:44:55',
        name: 'Zebra ZD420',
        connectionType: 'bluetooth',
        address: '00:11:22:33:44:55',
        signalStrength: -40,
      },
    ]);
  });

  it('connects using the printer address', async () => {
    mockBridge.connect.mockResolvedValue(undefined);
    const service = new NativePrinterService();

    await service.connect({
      id: '1',
      name: 'Zebra ZT411',
      connectionType: 'wifi',
      address: '10.0.0.5:6101',
    });

    expect(mockBridge.connect).toHaveBeenCalledWith(
      '10.0.0.5:6101',
      expect.any(Number),
    );
  });

  it('base64-encodes print data before sending it to the bridge', async () => {
    mockBridge.print.mockResolvedValue({ success: true, jobId: 'job-1' });
    const service = new NativePrinterService();

    const result = await service.print(new Uint8Array([94, 88, 65])); // "^XA"

    expect(mockBridge.print).toHaveBeenCalledWith('XlhB');
    expect(result).toEqual({ success: true, jobId: 'job-1' });
  });

  it('maps native status payloads onto PrinterStatus', async () => {
    mockBridge.getStatus.mockResolvedValue({
      state: 'ready',
      isReadyToPrint: true,
      batteryLevel: 80,
    });
    const service = new NativePrinterService();

    const status = await service.getStatus();

    expect(status).toEqual({
      state: PrinterState.Ready,
      isReadyToPrint: true,
      batteryLevel: 80,
      temperature: undefined,
    });
  });

  it('falls back to Offline for unrecognized native state strings', async () => {
    mockBridge.getStatus.mockResolvedValue({
      state: 'some_unrecognized_state',
      isReadyToPrint: false,
    });
    const service = new NativePrinterService();

    const status = await service.getStatus();

    expect(status.state).toBe(PrinterState.Offline);
  });

  it('delegates cancel/pause/resume/disconnect to the bridge', async () => {
    const service = new NativePrinterService();

    await service.cancel();
    await service.pause();
    await service.resume();
    await service.disconnect();

    expect(mockBridge.cancel).toHaveBeenCalledTimes(1);
    expect(mockBridge.pause).toHaveBeenCalledTimes(1);
    expect(mockBridge.resume).toHaveBeenCalledTimes(1);
    expect(mockBridge.disconnect).toHaveBeenCalledTimes(1);
  });
});
