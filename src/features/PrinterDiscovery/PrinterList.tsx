import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { DEFAULT_WIFI_PORT } from '../../services/NetworkWifiService';
import type { Printer } from '../../types/Printer';

/** Discovery state/actions are owned by App.tsx (via usePrinterDiscovery)
 * rather than this component, so auto-reconnect-on-launch and scan results
 * survive switching away from the Printers tab and back. */
interface PrinterListProps {
  bluetoothEnabled: boolean | null;
  discovered: Printer[];
  savedPrinters: Printer[];
  connectedPrinterId: string | null;
  connectingId: string | null;
  scanning: boolean;
  error: string | null;
  scanBluetooth: () => void;
  scanWifi: () => void;
  connectToPrinter: (printer: Printer) => void;
  connectManualWifi: (ipAddress: string, port?: number) => void;
}

export const PrinterList = React.memo(function ({
  bluetoothEnabled,
  discovered,
  savedPrinters,
  connectedPrinterId,
  connectingId,
  scanning,
  error,
  scanBluetooth,
  scanWifi,
  connectToPrinter,
  connectManualWifi,
}: PrinterListProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const [manualIp, setManualIp] = useState('');
  const [manualPort, setManualPort] = useState(String(DEFAULT_WIFI_PORT));

  const savedIds = new Set(savedPrinters.map(p => p.id));
  const manualConnectId = manualIp ? `${manualIp}:${manualPort || DEFAULT_WIFI_PORT}` : null;

  // Saved printers (e.g. a manually-connected WiFi target) should stay
  // visible even when they didn't come back in the latest scan.
  const discoveredIds = new Set(discovered.map(p => p.id));
  const printersToShow = [
    ...discovered,
    ...savedPrinters.filter(printer => !discoveredIds.has(printer.id)),
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        Printer Discovery
      </Text>

      {bluetoothEnabled === false && (
        <Text style={[styles.warning, { color: colors.warning }]}>
          Bluetooth is off. Tap Scan for Printers to turn it on.
        </Text>
      )}

      <View style={styles.row}>
        <PickerButton
          label={scanning ? 'Scanning…' : 'Scan for Printers'}
          onPress={scanBluetooth}
          disabled={scanning}
          colors={colors}
        />
        <PickerButton
          label={scanning ? 'Scanning…' : 'Scan Network'}
          onPress={scanWifi}
          disabled={scanning}
          colors={colors}
        />
      </View>

      <View style={styles.manualForm}>
        <TextInput
          value={manualIp}
          onChangeText={setManualIp}
          placeholder="Printer IP address"
          placeholderTextColor={colors.subtext}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border },
          ]}
        />
        <TextInput
          value={manualPort}
          onChangeText={setManualPort}
          placeholder="Port"
          placeholderTextColor={colors.subtext}
          keyboardType="number-pad"
          style={[
            styles.input,
            styles.portInput,
            { color: colors.text, borderColor: colors.border },
          ]}
        />
      </View>
      <PickerButton
        label="Connect by IP"
        onPress={() =>
          connectManualWifi(manualIp.trim(), Number(manualPort) || DEFAULT_WIFI_PORT)
        }
        disabled={!manualIp.trim() || connectingId === manualConnectId}
        colors={colors}
      />

      {scanning && <ActivityIndicator style={styles.spinner} />}
      {error && <Text style={styles.error}>{error}</Text>}

      {printersToShow.map(printer => (
        <PrinterRow
          key={printer.id}
          printer={printer}
          isSaved={savedIds.has(printer.id)}
          isConnected={connectedPrinterId === printer.id}
          isConnecting={connectingId === printer.id}
          onPress={() => connectToPrinter(printer)}
          colors={colors}
        />
      ))}

      {printersToShow.length === 0 && !scanning && (
        <Text style={[styles.emptyText, { color: colors.subtext }]}>
          No printers found yet.
        </Text>
      )}
    </View>
  );
});

interface PickerButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  colors: typeof lightColors;
}

function PickerButton({ label, onPress, disabled, colors }: PickerButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.scanButton,
        {
          backgroundColor: colors.buttonBackground,
          opacity: pressed || disabled ? 0.6 : 1,
        },
      ]}>
      <Text style={[styles.buttonText, { color: colors.buttonText }]}>
        {label}
      </Text>
    </Pressable>
  );
}

interface PrinterRowProps {
  printer: Printer;
  isSaved: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  onPress: () => void;
  colors: typeof lightColors;
}

function PrinterRow({
  printer,
  isSaved,
  isConnected,
  isConnecting,
  onPress,
  colors,
}: PrinterRowProps) {
  const subtitleParts = [
    printer.connectionType === 'bluetooth' ? 'Bluetooth' : 'WiFi',
    printer.address,
  ];
  if (printer.signalStrength != null) {
    subtitleParts.push(`${printer.signalStrength} dBm`);
  }
  if (isSaved) {
    subtitleParts.push('Saved');
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isConnecting}
      style={({ pressed }) => [
        styles.printerRow,
        {
          borderColor: colors.border,
          opacity: pressed || isConnecting ? 0.6 : 1,
        },
      ]}>
      <View style={styles.rowText}>
        <Text style={[styles.rowName, { color: colors.text }]}>
          {printer.name}
        </Text>
        <Text style={[styles.rowSubtitle, { color: colors.subtext }]}>
          {subtitleParts.join(' · ')}
        </Text>
      </View>
      {isConnecting ? (
        <ActivityIndicator />
      ) : (
        <Text style={{ color: isConnected ? colors.success : colors.subtext }}>
          {isConnected ? 'Connected' : 'Connect'}
        </Text>
      )}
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
  warning: '#B26A00',
  success: '#2E7D32',
};

const darkColors = {
  background: '#111111',
  text: '#FFFFFF',
  subtext: '#AAAAAA',
  border: '#444444',
  buttonBackground: '#FFFFFF',
  buttonText: '#111111',
  warning: '#FFB74D',
  success: '#81C784',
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
  warning: {
    marginBottom: 12,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  manualForm: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 16,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  portInput: {
    flex: 0,
    width: 80,
  },
  scanButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 8,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  spinner: {
    marginTop: 16,
  },
  error: {
    color: '#D32F2F',
    marginTop: 12,
    textAlign: 'center',
  },
  emptyText: {
    marginTop: 12,
  },
  printerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  rowText: {
    flexShrink: 1,
  },
  rowName: {
    fontWeight: '600',
  },
  rowSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
});
