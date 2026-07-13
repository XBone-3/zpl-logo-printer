import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { useHistory } from './useHistory';
import { decodeBase64 } from '../../utils/base64';
import type { PrintHistoryEntry, PrintHistoryStatus } from '../../types/History';
import type { ProcessedImage } from '../../types/Image';

interface PrintHistoryProps {
  /** Bumped by the parent whenever a print finishes, so this list re-fetches. */
  refreshSignal?: number;
  onReprint?: (image: ProcessedImage) => void;
}

type StatusFilter = 'all' | PrintHistoryStatus;

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'success', label: 'Success' },
  { value: 'error', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatTimestamp(ms: number): string {
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

export const PrintHistory = React.memo(function ({
  refreshSignal,
  onReprint,
}: PrintHistoryProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const { entries, refresh, remove, clear } = useHistory();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    refresh();
  }, [refreshSignal, refresh]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter(entry => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) {
        return false;
      }
      if (query && !entry.printerName.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [entries, search, statusFilter]);

  if (entries.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>Print History</Text>
        <Text style={[styles.emptyText, { color: colors.subtext }]}>
          No prints yet. Finished print jobs will show up here.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Print History</Text>

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search by printer name"
        placeholderTextColor={colors.subtext}
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, { color: colors.text, borderColor: colors.border }]}
      />

      <View style={styles.row}>
        {STATUS_FILTERS.map(filter => (
          <OptionButton
            key={filter.value}
            label={filter.label}
            active={statusFilter === filter.value}
            onPress={() => setStatusFilter(filter.value)}
            colors={colors}
          />
        ))}
      </View>

      {filtered.length === 0 && (
        <Text style={[styles.emptyText, { color: colors.subtext }]}>
          No history entries match.
        </Text>
      )}

      {filtered.map(entry => (
        <HistoryRow
          key={entry.id}
          entry={entry}
          onReprint={onReprint}
          onRemove={remove}
          colors={colors}
        />
      ))}

      <OptionButton label="Clear History" active={false} onPress={clear} colors={colors} />
    </View>
  );
});

interface HistoryRowProps {
  entry: PrintHistoryEntry;
  onReprint?: (image: ProcessedImage) => void;
  onRemove: (id: string) => void;
  colors: typeof lightColors;
}

const STATUS_LABELS: Record<PrintHistoryStatus, string> = {
  success: 'Success',
  error: 'Failed',
  cancelled: 'Cancelled',
};

function HistoryRow({ entry, onReprint, onRemove, colors }: HistoryRowProps) {
  const statusColor =
    entry.status === 'success'
      ? colors.success
      : entry.status === 'error'
        ? colors.error
        : colors.subtext;

  return (
    <View style={[styles.rowContainer, { borderColor: colors.border }]}>
      <Image source={{ uri: entry.previewUri }} style={styles.thumbnail} resizeMode="contain" />
      <View style={styles.rowDetails}>
        <Text style={[styles.rowPrinter, { color: colors.text }]}>{entry.printerName}</Text>
        <Text style={{ color: colors.subtext }}>{formatTimestamp(entry.timestamp)}</Text>
        <Text style={{ color: statusColor }}>
          {STATUS_LABELS[entry.status]} · {entry.copies}{' '}
          {entry.copies === 1 ? 'copy' : 'copies'}
        </Text>
        <Text style={{ color: colors.subtext }}>
          Darkness {entry.darkness} · Speed {entry.speed} · {entry.labelSize}
        </Text>
        <View style={styles.rowButtons}>
          <OptionButton
            label="Reprint"
            active={false}
            onPress={() =>
              onReprint?.({
                uri: entry.previewUri,
                width: entry.imageWidth,
                height: entry.imageHeight,
                bitmap: decodeBase64(entry.bitmapBase64),
              })
            }
            colors={colors}
          />
          <OptionButton
            label="Remove"
            active={false}
            onPress={() => onRemove(entry.id)}
            colors={colors}
          />
        </View>
      </View>
    </View>
  );
}

interface OptionButtonProps {
  label: string;
  active: boolean;
  onPress: () => void;
  colors: typeof lightColors;
}

function OptionButton({ label, active, onPress, colors }: OptionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: active ? colors.buttonActiveBackground : colors.buttonBackground,
          opacity: pressed ? 0.6 : 1,
        },
      ]}>
      <Text
        style={[
          styles.buttonText,
          { color: active ? colors.buttonActiveText : colors.buttonText },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const lightColors = {
  background: '#FFFFFF',
  text: '#111111',
  subtext: '#666666',
  border: '#CCCCCC',
  buttonBackground: '#111111',
  buttonText: '#FFFFFF',
  buttonActiveBackground: '#0057B8',
  buttonActiveText: '#FFFFFF',
  success: '#2E7D32',
  error: '#D32F2F',
};

const darkColors = {
  background: '#111111',
  text: '#FFFFFF',
  subtext: '#AAAAAA',
  border: '#444444',
  buttonBackground: '#FFFFFF',
  buttonText: '#111111',
  buttonActiveBackground: '#5AA9FF',
  buttonActiveText: '#111111',
  success: '#81C784',
  error: '#EF9A9A',
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  emptyText: {
    marginBottom: 12,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  rowContainer: {
    flexDirection: 'row',
    width: '100%',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  thumbnail: {
    width: 72,
    height: 108,
    backgroundColor: '#EEEEEE',
  },
  rowDetails: {
    flex: 1,
    gap: 2,
  },
  rowPrinter: {
    fontWeight: '600',
  },
  rowButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});
