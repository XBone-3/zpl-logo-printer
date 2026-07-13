import { useCallback, useEffect, useState } from 'react';
import {
  clearPrintHistory,
  getPrintHistory,
  removePrintHistoryEntry,
} from '../../services/HistoryStore';
import type { PrintHistoryEntry } from '../../types/History';

export function useHistory() {
  const [entries, setEntries] = useState<PrintHistoryEntry[]>([]);

  const refresh = useCallback(async () => {
    const stored = await getPrintHistory();
    setEntries(stored);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remove = useCallback(
    async (id: string) => {
      await removePrintHistoryEntry(id);
      await refresh();
    },
    [refresh],
  );

  const clear = useCallback(async () => {
    await clearPrintHistory();
    await refresh();
  }, [refresh]);

  return { entries, refresh, remove, clear };
}
