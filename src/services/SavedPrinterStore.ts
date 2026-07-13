import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Printer } from '../types/Printer';

const SAVED_PRINTERS_KEY = '@zpl_logo_printer/saved_printers';
const LAST_USED_PRINTER_ID_KEY = '@zpl_logo_printer/last_used_printer_id';

export async function getSavedPrinters(): Promise<Printer[]> {
  const raw = await AsyncStorage.getItem(SAVED_PRINTERS_KEY);
  return raw ? (JSON.parse(raw) as Printer[]) : [];
}

export async function savePrinter(printer: Printer): Promise<void> {
  const printers = await getSavedPrinters();
  const withoutExisting = printers.filter(p => p.id !== printer.id);
  await AsyncStorage.setItem(
    SAVED_PRINTERS_KEY,
    JSON.stringify([...withoutExisting, printer]),
  );
}

export async function removeSavedPrinter(printerId: string): Promise<void> {
  const printers = await getSavedPrinters();
  await AsyncStorage.setItem(
    SAVED_PRINTERS_KEY,
    JSON.stringify(printers.filter(p => p.id !== printerId)),
  );
}

export async function getLastUsedPrinterId(): Promise<string | null> {
  return AsyncStorage.getItem(LAST_USED_PRINTER_ID_KEY);
}

export async function setLastUsedPrinterId(printerId: string): Promise<void> {
  await AsyncStorage.setItem(LAST_USED_PRINTER_ID_KEY, printerId);
}
