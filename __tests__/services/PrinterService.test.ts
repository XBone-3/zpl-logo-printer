import { MockPrinterService } from '../../src/services/MockPrinterService';
import { PrinterState } from '../../src/types/Printer';

describe('MockPrinterService', () => {
  it('discovers a non-empty list of printers', async () => {
    const service = new MockPrinterService();
    const printers = await service.discoverPrinters();

    expect(printers.length).toBeGreaterThan(0);
    printers.forEach(printer => {
      expect(printer.id).toEqual(expect.any(String));
      expect(printer.name).toEqual(expect.any(String));
      expect(['bluetooth', 'wifi']).toContain(printer.connectionType);
    });
  });

  it('reports offline status before connecting', async () => {
    const service = new MockPrinterService();
    const status = await service.getStatus();

    expect(status.state).toBe(PrinterState.Offline);
    expect(status.isReadyToPrint).toBe(false);
  });

  it('reports ready status after connecting', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();

    await service.connect(printer);
    const status = await service.getStatus();

    expect(status.state).toBe(PrinterState.Ready);
    expect(status.isReadyToPrint).toBe(true);
  });

  it('rejects printing when no printer is connected', async () => {
    const service = new MockPrinterService();

    await expect(service.print(new Uint8Array([1, 2, 3]))).rejects.toThrow(
      /no printer connected/i,
    );
  });

  it('rejects printing empty data', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);

    await expect(service.print(new Uint8Array())).rejects.toThrow(
      /data is empty/i,
    );
  });

  it('prints successfully once connected and sets status to printing', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);

    const result = await service.print(new Uint8Array([1, 2, 3]));

    expect(result.success).toBe(true);
    expect(result.jobId).toEqual(expect.any(String));
    expect((await service.getStatus()).state).toBe(PrinterState.Printing);
  });

  it('cancels an in-progress job back to ready', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);
    await service.print(new Uint8Array([1, 2, 3]));

    await service.cancel();

    expect((await service.getStatus()).state).toBe(PrinterState.Ready);
  });

  it('rejects cancel when no job is in progress', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);

    await expect(service.cancel()).rejects.toThrow(/no print job/i);
  });

  it('pauses and resumes an in-progress job', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);
    await service.print(new Uint8Array([1, 2, 3]));

    await service.pause();
    expect((await service.getStatus()).state).toBe(PrinterState.Paused);

    await service.resume();
    expect((await service.getStatus()).state).toBe(PrinterState.Printing);
  });

  it('rejects pause when nothing is printing', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);

    await expect(service.pause()).rejects.toThrow(/no print job/i);
  });

  it('rejects resume when nothing is paused', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);
    await service.print(new Uint8Array([1, 2, 3]));

    await expect(service.resume()).rejects.toThrow(/no print job/i);
  });

  it('disconnects back to offline from any state', async () => {
    const service = new MockPrinterService();
    const [printer] = await service.discoverPrinters();
    await service.connect(printer);
    await service.print(new Uint8Array([1, 2, 3]));

    await service.disconnect();

    expect((await service.getStatus()).state).toBe(PrinterState.Offline);
  });
});
