/** Framework-agnostic print queue logic, kept separate from the React hook
 * that wraps it so the copy-loop, cancel, and error handling can be unit
 * tested directly without any React test infrastructure. */

export interface PrintQueueCallbacks {
  write: (data: Uint8Array) => Promise<void>;
  onProgress?: (copyNumber: number, totalCopies: number) => void;
  shouldCancel?: () => boolean;
}

export interface PrintQueueResult {
  printed: number;
  cancelled: boolean;
}

/** Writes `data` to the printer `copies` times, checking `shouldCancel`
 * before each copy. Stops and rejects on the first write failure - the
 * caller decides whether to retry. */
export async function runPrintQueue(
  data: Uint8Array,
  copies: number,
  callbacks: PrintQueueCallbacks,
): Promise<PrintQueueResult> {
  for (let copyNumber = 1; copyNumber <= copies; copyNumber++) {
    if (callbacks.shouldCancel?.()) {
      return { printed: copyNumber - 1, cancelled: true };
    }
    callbacks.onProgress?.(copyNumber, copies);
    await callbacks.write(data);
  }
  return { printed: copies, cancelled: false };
}
