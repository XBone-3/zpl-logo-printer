import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addPrintHistoryEntry,
  clearPrintHistory,
  getPrintHistory,
  removePrintHistoryEntry,
} from '../../src/services/HistoryStore';
import type { PrintHistoryEntry } from '../../src/types/History';

function makeEntry(overrides: Partial<PrintHistoryEntry> = {}): PrintHistoryEntry {
  return {
    id: 'entry-1',
    timestamp: 1700000000000,
    previewUri: 'data:image/png;base64,abc',
    imageWidth: 812,
    imageHeight: 1218,
    bitmapBase64: 'AAAA',
    printerName: 'Zebra ZD420',
    printerAddress: '00:11:22:33:44:55',
    copies: 1,
    status: 'success',
    darkness: 8,
    speed: 4,
    orientation: 'normal',
    labelSize: '4x6',
    ...overrides,
  };
}

describe('HistoryStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns an empty list when nothing has been recorded', async () => {
    await expect(getPrintHistory()).resolves.toEqual([]);
  });

  it('adds entries newest-first', async () => {
    const first = makeEntry({ id: 'a' });
    const second = makeEntry({ id: 'b' });

    await addPrintHistoryEntry(first);
    await addPrintHistoryEntry(second);

    await expect(getPrintHistory()).resolves.toEqual([second, first]);
  });

  it('removes an entry by id', async () => {
    await addPrintHistoryEntry(makeEntry({ id: 'a' }));
    await addPrintHistoryEntry(makeEntry({ id: 'b' }));

    await removePrintHistoryEntry('a');

    await expect(getPrintHistory()).resolves.toEqual([makeEntry({ id: 'b' })]);
  });

  it('clears all entries', async () => {
    await addPrintHistoryEntry(makeEntry({ id: 'a' }));
    await addPrintHistoryEntry(makeEntry({ id: 'b' }));

    await clearPrintHistory();

    await expect(getPrintHistory()).resolves.toEqual([]);
  });

  it('caps stored entries at 20, dropping the oldest', async () => {
    for (let i = 0; i < 25; i++) {
      await addPrintHistoryEntry(makeEntry({ id: `entry-${i}` }));
    }

    const history = await getPrintHistory();

    expect(history.length).toBe(20);
    expect(history[0].id).toBe('entry-24');
    expect(history[history.length - 1].id).toBe('entry-5');
  });
});
