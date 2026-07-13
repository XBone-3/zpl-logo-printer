import { useCallback, useEffect, useState } from 'react';
import { getPrintSettings, savePrintSettings } from '../../services/SettingsStore';
import { DEFAULT_PRINT_SETTINGS } from '../../types/Settings';
import type { PrintSettings } from '../../types/Settings';

export function useSettings() {
  const [settings, setSettings] = useState<PrintSettings>(DEFAULT_PRINT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPrintSettings().then(saved => {
      if (!cancelled) {
        setSettings(saved);
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const update = useCallback((changes: Partial<PrintSettings>) => {
    setSettings(prev => {
      const next: PrintSettings = {
        ...prev,
        ...changes,
        margins: { ...prev.margins, ...changes.margins },
      };
      savePrintSettings(next);
      return next;
    });
  }, []);

  const resetToDefaults = useCallback(() => {
    setSettings(DEFAULT_PRINT_SETTINGS);
    savePrintSettings(DEFAULT_PRINT_SETTINGS);
  }, []);

  return { settings, loaded, update, resetToDefaults };
}
