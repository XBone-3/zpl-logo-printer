import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PRINT_SETTINGS, type PrintSettings } from '../types/Settings';

const PRINT_SETTINGS_KEY = '@zpl_logo_printer/print_settings';

/** Merges saved settings over the defaults (rather than trusting storage
 * outright) so a future release that adds new fields still gets sane
 * values for anyone with an older, partial settings blob persisted. */
export async function getPrintSettings(): Promise<PrintSettings> {
  const raw = await AsyncStorage.getItem(PRINT_SETTINGS_KEY);
  if (!raw) {
    return DEFAULT_PRINT_SETTINGS;
  }
  try {
    const saved = JSON.parse(raw) as Partial<PrintSettings>;
    return {
      ...DEFAULT_PRINT_SETTINGS,
      ...saved,
      margins: { ...DEFAULT_PRINT_SETTINGS.margins, ...saved.margins },
    };
  } catch {
    return DEFAULT_PRINT_SETTINGS;
  }
}

export async function savePrintSettings(settings: PrintSettings): Promise<void> {
  await AsyncStorage.setItem(PRINT_SETTINGS_KEY, JSON.stringify(settings));
}
