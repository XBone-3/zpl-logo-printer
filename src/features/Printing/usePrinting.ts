import { useCallback, useRef, useState } from 'react';
import { bluetoothService, wifiService } from '../../services/transports';
import { generateZpl } from '../../services/ZplGenerator';
import { runPrintQueue } from '../../services/PrintQueueRunner';
import { addPrintHistoryEntry } from '../../services/HistoryStore';
import { asciiToBytes } from '../../utils/ascii';
import { encodeBase64 } from '../../utils/base64';
import { useSettings } from '../Settings/useSettings';
import type { Printer } from '../../types/Printer';
import type { ProcessedImage } from '../../types/Image';
import type { PrintHistoryStatus } from '../../types/History';

export type PrintStatus = 'idle' | 'printing' | 'success' | 'error' | 'cancelled';

function generateHistoryId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface LastJob {
  image: ProcessedImage;
  copies: number;
}

export function usePrinting(connectedPrinter: Printer | null) {
  const { settings } = useSettings();
  const [status, setStatus] = useState<PrintStatus>('idle');
  const [currentCopy, setCurrentCopy] = useState(0);
  const [totalCopies, setTotalCopies] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const cancelRequested = useRef(false);
  const lastJob = useRef<LastJob | null>(null);

  const print = useCallback(
    async (image: ProcessedImage, copies: number = 1) => {
      if (!connectedPrinter) {
        setStatus('error');
        setError('No printer connected.');
        return;
      }
      const printer = connectedPrinter;

      cancelRequested.current = false;
      lastJob.current = { image, copies };
      setError(null);
      setStatus('printing');
      setCurrentCopy(0);
      setTotalCopies(copies);

      const zpl = generateZpl(
        {
          width: image.width,
          height: image.height,
          bitmap: image.bitmap,
        },
        {
          darkness: settings.darkness,
          speed: settings.speed,
          orientation: settings.orientation,
        },
      );
      const data = asciiToBytes(zpl);
      const write =
        printer.connectionType === 'bluetooth'
          ? bluetoothService.write.bind(bluetoothService)
          : wifiService.write.bind(wifiService);

      const recordHistory = (resultStatus: PrintHistoryStatus) =>
        addPrintHistoryEntry({
          id: generateHistoryId(),
          timestamp: Date.now(),
          previewUri: image.uri,
          imageWidth: image.width,
          imageHeight: image.height,
          bitmapBase64: encodeBase64(image.bitmap),
          printerName: printer.name,
          printerAddress: printer.address,
          copies,
          status: resultStatus,
          darkness: settings.darkness,
          speed: settings.speed,
          orientation: settings.orientation,
          labelSize: settings.labelSize,
        });

      try {
        const result = await runPrintQueue(data, copies, {
          write,
          onProgress: setCurrentCopy,
          shouldCancel: () => cancelRequested.current,
        });
        const finalStatus = result.cancelled ? 'cancelled' : 'success';
        setStatus(finalStatus);
        await recordHistory(finalStatus);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Print failed.');
        setStatus('error');
        await recordHistory('error');
      }
    },
    [connectedPrinter, settings],
  );

  const cancel = useCallback(() => {
    cancelRequested.current = true;
  }, []);

  const retry = useCallback(() => {
    if (!lastJob.current) {
      return;
    }
    return print(lastJob.current.image, lastJob.current.copies);
  }, [print]);

  return {
    status,
    currentCopy,
    totalCopies,
    error,
    print,
    cancel,
    retry,
  };
}
