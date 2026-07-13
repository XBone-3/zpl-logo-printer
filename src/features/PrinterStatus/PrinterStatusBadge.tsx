import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { usePrinterStatus } from '../../hooks/usePrinterStatus';
import { PrinterState } from '../../types/Printer';
import type { Printer } from '../../types/Printer';

interface PrinterStatusBadgeProps {
  connectedPrinter: Printer | null;
  isPrinting: boolean;
}

const STATE_PRESENTATION: Record<PrinterState, { label: string; color: string }> = {
  [PrinterState.Offline]: { label: 'Offline', color: '#9E9E9E' },
  [PrinterState.Ready]: { label: 'Ready', color: '#2E7D32' },
  [PrinterState.Printing]: { label: 'Printing', color: '#0057B8' },
  [PrinterState.Paused]: { label: 'Paused', color: '#B26A00' },
  [PrinterState.PaperOut]: { label: 'Paper Out', color: '#D32F2F' },
  [PrinterState.RibbonOut]: { label: 'Ribbon Out', color: '#D32F2F' },
  [PrinterState.HeadOpen]: { label: 'Head Open', color: '#D32F2F' },
  [PrinterState.TemperatureAlert]: { label: 'Temperature Alert', color: '#D32F2F' },
  [PrinterState.NeedsAttention]: {
    label: 'Needs Attention (check paper/ribbon/head)',
    color: '#D32F2F',
  },
};

export const PrinterStatusBadge = React.memo(function ({
  connectedPrinter,
  isPrinting,
}: PrinterStatusBadgeProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const { status, checking, refresh } = usePrinterStatus(
    connectedPrinter,
    isPrinting,
  );

  if (!connectedPrinter) {
    return null;
  }

  const presentation = STATE_PRESENTATION[status.state];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        Printer Status
      </Text>

      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: presentation.color }]} />
        <Text style={[styles.stateLabel, { color: colors.text }]}>
          {presentation.label}
        </Text>
        {checking && (
          <ActivityIndicator size="small" style={styles.spinner} />
        )}
      </View>

      {status.temperature != null && (
        <Text style={{ color: colors.subtext }}>
          Head temperature: {status.temperature}°C
        </Text>
      )}
      {status.batteryLevel != null && (
        <Text style={{ color: colors.subtext }}>
          Battery: {status.batteryLevel}%
        </Text>
      )}

      <Pressable
        onPress={refresh}
        disabled={checking}
        style={({ pressed }) => [
          styles.refreshButton,
          { opacity: pressed || checking ? 0.6 : 1 },
        ]}>
        <Text style={{ color: colors.link }}>Refresh</Text>
      </Pressable>
    </View>
  );
});

const lightColors = {
  background: '#FFFFFF',
  text: '#111111',
  subtext: '#666666',
  link: '#0057B8',
};

const darkColors = {
  background: '#111111',
  text: '#FFFFFF',
  subtext: '#AAAAAA',
  link: '#5AA9FF',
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stateLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  spinner: {
    marginLeft: 4,
  },
  refreshButton: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
});
