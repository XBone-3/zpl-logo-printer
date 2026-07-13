import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getLastUsedPrinterId,
  getSavedPrinters,
  removeSavedPrinter,
  savePrinter,
  setLastUsedPrinterId,
} from '../../src/services/SavedPrinterStore';
import type { Printer } from '../../src/types/Printer';

const printerA: Printer = {
  id: 'a',
  name: 'Zebra ZD420',
  connectionType: 'bluetooth',
  address: '00:11:22:33:44:55',
};

const printerB: Printer = {
  id: 'b',
  name: 'Zebra ZT411',
  connectionType: 'wifi',
  address: '192.168.1.50:6101',
};

describe('SavedPrinterStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns an empty list when nothing has been saved', async () => {
    await expect(getSavedPrinters()).resolves.toEqual([]);
  });

  it('saves and retrieves printers', async () => {
    await savePrinter(printerA);
    await savePrinter(printerB);

    await expect(getSavedPrinters()).resolves.toEqual([printerA, printerB]);
  });

  it('replaces an existing entry with the same id instead of duplicating it', async () => {
    await savePrinter(printerA);
    const renamed: Printer = { ...printerA, name: 'Renamed Zebra' };

    await savePrinter(renamed);

    await expect(getSavedPrinters()).resolves.toEqual([renamed]);
  });

  it('removes a saved printer by id', async () => {
    await savePrinter(printerA);
    await savePrinter(printerB);

    await removeSavedPrinter(printerA.id);

    await expect(getSavedPrinters()).resolves.toEqual([printerB]);
  });

  it('returns null for the last-used printer id before one is set', async () => {
    await expect(getLastUsedPrinterId()).resolves.toBeNull();
  });

  it('persists the last-used printer id', async () => {
    await setLastUsedPrinterId(printerA.id);

    await expect(getLastUsedPrinterId()).resolves.toBe(printerA.id);
  });
});
