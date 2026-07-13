import { useCallback, useEffect, useRef, useState } from 'react';
import { bluetoothService, wifiService } from '../services/transports';
import { queryPrinterStatus } from '../services/PrinterStatusService';
import { PrinterState } from '../types/Printer';
import type { Printer, PrinterStatus } from '../types/Printer';

const POLL_INTERVAL_MS = 10000;

const OFFLINE_STATUS: PrinterStatus = {
  state: PrinterState.Offline,
  isReadyToPrint: false,
};
const PRINTING_STATUS: PrinterStatus = {
  state: PrinterState.Printing,
  isReadyToPrint: false,
};

/** Polls printer status over the already-connected transport. Skips the
 * actual status query while this app is mid-print (reporting Printing
 * locally instead), since interleaving a ~HS status query with an
 * in-flight ZPL byte stream on the same socket could corrupt either. */
export function usePrinterStatus(
  connectedPrinter: Printer | null,
  isPrinting: boolean,
) {
  const [status, setStatus] = useState<PrinterStatus>(OFFLINE_STATUS);
  const [checking, setChecking] = useState(false);
  const isPrintingRef = useRef(isPrinting);
  isPrintingRef.current = isPrinting;

  const refresh = useCallback(async () => {
    if (!connectedPrinter) {
      setStatus(OFFLINE_STATUS);
      return;
    }
    if (isPrintingRef.current) {
      setStatus(PRINTING_STATUS);
      return;
    }
    setChecking(true);
    try {
      const transport =
        connectedPrinter.connectionType === 'bluetooth'
          ? bluetoothService
          : wifiService;
      const result = await queryPrinterStatus({
        writeAndRead: transport.writeAndRead.bind(transport),
      });
      setStatus(result);
    } catch {
      setStatus(OFFLINE_STATUS);
    } finally {
      setChecking(false);
    }
  }, [connectedPrinter]);

  useEffect(() => {
    if (isPrinting) {
      setStatus(PRINTING_STATUS);
      return;
    }
    refresh();
  }, [isPrinting, refresh]);

  useEffect(() => {
    if (!connectedPrinter) {
      return undefined;
    }
    const interval = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [connectedPrinter, refresh]);

  return { status, checking, refresh };
}
