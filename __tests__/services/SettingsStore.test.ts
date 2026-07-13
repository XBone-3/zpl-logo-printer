import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPrintSettings, savePrintSettings } from '../../src/services/SettingsStore';
import { DEFAULT_PRINT_SETTINGS } from '../../src/types/Settings';
import type { PrintSettings } from '../../src/types/Settings';

describe('SettingsStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns the defaults when nothing has been saved', async () => {
    await expect(getPrintSettings()).resolves.toEqual(DEFAULT_PRINT_SETTINGS);
  });

  it('saves and retrieves settings', async () => {
    const custom: PrintSettings = {
      darkness: 12,
      speed: 6,
      orientation: 'inverted',
      margins: { top: 0.5, bottom: 0.5, left: 0.25, right: 0.25 },
      scaling: 150,
      labelSize: '4x8',
    };

    await savePrintSettings(custom);

    await expect(getPrintSettings()).resolves.toEqual(custom);
  });

  it('fills in missing fields from defaults for a partial saved blob', async () => {
    await AsyncStorage.setItem(
      '@zpl_logo_printer/print_settings',
      JSON.stringify({ darkness: 10 }),
    );

    await expect(getPrintSettings()).resolves.toEqual({
      ...DEFAULT_PRINT_SETTINGS,
      darkness: 10,
    });
  });

  it('fills in missing margin fields from defaults for a partial margins object', async () => {
    await AsyncStorage.setItem(
      '@zpl_logo_printer/print_settings',
      JSON.stringify({ margins: { top: 1 } }),
    );

    await expect(getPrintSettings()).resolves.toEqual({
      ...DEFAULT_PRINT_SETTINGS,
      margins: { ...DEFAULT_PRINT_SETTINGS.margins, top: 1 },
    });
  });

  it('falls back to defaults when the stored value is corrupt JSON', async () => {
    await AsyncStorage.setItem('@zpl_logo_printer/print_settings', 'not json');

    await expect(getPrintSettings()).resolves.toEqual(DEFAULT_PRINT_SETTINGS);
  });
});
