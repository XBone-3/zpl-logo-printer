import { asciiToBytes } from '../utils/ascii';
import { PrinterState, type PrinterStatus } from '../types/Printer';

const HOST_STATUS_COMMAND = '~HS';
const DEFAULT_STATUS_TIMEOUT_MS = 2000;

export interface QueryPrinterStatusOptions {
  writeAndRead: (data: Uint8Array, timeoutMs?: number) => Promise<Uint8Array>;
  timeoutMs?: number;
}

/**
 * Queries printer status via the ZPL ~HS (Host Status) command, sent over
 * whichever transport the printer is connected through.
 *
 * Per Zebra's documented ~HS behavior, a printer in one of MEDIA OUT,
 * RIBBON OUT, HEAD OPEN, REWINDER FULL, or HEAD OVER-TEMPERATURE sends no
 * reply to ~HS at all. Rather than parse the response's positional bit
 * fields (whose exact layout isn't reliably verifiable without the
 * proprietary Zebra SDK - see Phase 5), a timed-out query is reported as
 * the single composite PrinterState.NeedsAttention, and any reply at all
 * is treated as Ready. This is honest about what can and can't be
 * determined from a raw socket connection.
 */
export async function queryPrinterStatus(
  options: QueryPrinterStatusOptions,
): Promise<PrinterStatus> {
  const response = await options.writeAndRead(
    asciiToBytes(HOST_STATUS_COMMAND),
    options.timeoutMs ?? DEFAULT_STATUS_TIMEOUT_MS,
  );

  if (response.length === 0) {
    return { state: PrinterState.NeedsAttention, isReadyToPrint: false };
  }
  return { state: PrinterState.Ready, isReadyToPrint: true };
}
