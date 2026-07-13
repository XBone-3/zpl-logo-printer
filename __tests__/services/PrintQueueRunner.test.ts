import { runPrintQueue } from '../../src/services/PrintQueueRunner';

describe('runPrintQueue', () => {
  it('writes once for a single copy', async () => {
    const write = jest.fn().mockResolvedValue(undefined);
    const data = new Uint8Array([1, 2, 3]);

    const result = await runPrintQueue(data, 1, { write });

    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(data);
    expect(result).toEqual({ printed: 1, cancelled: false });
  });

  it('writes once per copy for multiple copies', async () => {
    const write = jest.fn().mockResolvedValue(undefined);

    const result = await runPrintQueue(new Uint8Array([1]), 5, { write });

    expect(write).toHaveBeenCalledTimes(5);
    expect(result).toEqual({ printed: 5, cancelled: false });
  });

  it('reports progress before each write, in order', async () => {
    const write = jest.fn().mockResolvedValue(undefined);
    const progress: Array<[number, number]> = [];

    await runPrintQueue(new Uint8Array([1]), 3, {
      write,
      onProgress: (copy, total) => progress.push([copy, total]),
    });

    expect(progress).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
    ]);
  });

  it('stops before writing once cancellation is requested', async () => {
    const write = jest.fn().mockResolvedValue(undefined);
    let cancelled = false;

    const result = await runPrintQueue(new Uint8Array([1]), 5, {
      write,
      onProgress: copy => {
        if (copy === 3) {
          cancelled = true;
        }
      },
      shouldCancel: () => cancelled,
    });

    // shouldCancel is checked at the top of each iteration, before that
    // copy's onProgress/write - so copy 3 (which flips the flag) still
    // completes, and only copy 4 onward is skipped.
    expect(write).toHaveBeenCalledTimes(3);
    expect(result).toEqual({ printed: 3, cancelled: true });
  });

  it('does not print anything when cancelled before the first copy', async () => {
    const write = jest.fn().mockResolvedValue(undefined);

    const result = await runPrintQueue(new Uint8Array([1]), 3, {
      write,
      shouldCancel: () => true,
    });

    expect(write).not.toHaveBeenCalled();
    expect(result).toEqual({ printed: 0, cancelled: true });
  });

  it('propagates a write failure and stops the queue', async () => {
    const write = jest
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('socket closed'));

    await expect(
      runPrintQueue(new Uint8Array([1]), 5, { write }),
    ).rejects.toThrow('socket closed');
    expect(write).toHaveBeenCalledTimes(2);
  });
});
