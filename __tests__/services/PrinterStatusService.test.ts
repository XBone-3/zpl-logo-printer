import { queryPrinterStatus } from '../../src/services/PrinterStatusService';
import { PrinterState } from '../../src/types/Printer';

function bytesToString(bytes: Uint8Array): string {
  return String.fromCharCode(...Array.from(bytes));
}

describe('queryPrinterStatus', () => {
  it('sends the ZPL ~HS host status command', async () => {
    const writeAndRead = jest.fn().mockResolvedValue(new Uint8Array([1]));

    await queryPrinterStatus({ writeAndRead });

    const [sentData] = writeAndRead.mock.calls[0];
    expect(bytesToString(sentData)).toBe('~HS');
  });

  it('reports Ready when the printer replies at all', async () => {
    const writeAndRead = jest
      .fn()
      .mockResolvedValue(new Uint8Array([1, 2, 3]));

    const status = await queryPrinterStatus({ writeAndRead });

    expect(status).toEqual({
      state: PrinterState.Ready,
      isReadyToPrint: true,
    });
  });

  it('reports NeedsAttention when the printer does not respond in time', async () => {
    const writeAndRead = jest.fn().mockResolvedValue(new Uint8Array());

    const status = await queryPrinterStatus({ writeAndRead });

    expect(status).toEqual({
      state: PrinterState.NeedsAttention,
      isReadyToPrint: false,
    });
  });

  it('uses the default timeout when none is given', async () => {
    const writeAndRead = jest.fn().mockResolvedValue(new Uint8Array([1]));

    await queryPrinterStatus({ writeAndRead });

    expect(writeAndRead).toHaveBeenCalledWith(expect.any(Uint8Array), 2000);
  });

  it('passes a custom timeout through to writeAndRead', async () => {
    const writeAndRead = jest.fn().mockResolvedValue(new Uint8Array([1]));

    await queryPrinterStatus({ writeAndRead, timeoutMs: 3000 });

    expect(writeAndRead).toHaveBeenCalledWith(expect.any(Uint8Array), 3000);
  });
});
