import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PrintHistoryEntry } from '../types/History';

const HISTORY_KEY = '@zpl_logo_printer/print_history';
/** Each entry embeds a base64 bitmap for reprinting, so history is capped
 * to keep AsyncStorage usage bounded - this is the "old entries cleaned
 * up" requirement, applied automatically rather than on a schedule. */
const MAX_HISTORY_ENTRIES = 20;

export async function getPrintHistory(): Promise<PrintHistoryEntry[]> {
  const raw = await AsyncStorage.getItem(HISTORY_KEY);
  return raw ? (JSON.parse(raw) as PrintHistoryEntry[]) : [];
}

/** Newest entries are kept first; entries beyond MAX_HISTORY_ENTRIES are dropped. */
export async function addPrintHistoryEntry(entry: PrintHistoryEntry): Promise<void> {
  const history = await getPrintHistory();
  const next = [entry, ...history].slice(0, MAX_HISTORY_ENTRIES);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
}

export async function removePrintHistoryEntry(id: string): Promise<void> {
  const history = await getPrintHistory();
  await AsyncStorage.setItem(
    HISTORY_KEY,
    JSON.stringify(history.filter(entry => entry.id !== id)),
  );
}

export async function clearPrintHistory(): Promise<void> {
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([]));
}
