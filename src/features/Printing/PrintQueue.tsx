import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { usePrinting } from './usePrinting';
import type { ProcessedImage } from '../../types/Image';
import type { Printer } from '../../types/Printer';

interface PrintQueueProps {
  image: ProcessedImage | null;
  connectedPrinter: Printer | null;
  onIsPrintingChange?: (isPrinting: boolean) => void;
  onPrintFinished?: () => void;
}

const FINISHED_STATUSES = new Set(['success', 'error', 'cancelled']);

export const PrintQueue = React.memo(function ({
  image,
  connectedPrinter,
  onIsPrintingChange,
  onPrintFinished,
}: PrintQueueProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const { status, currentCopy, totalCopies, error, print, cancel, retry } =
    usePrinting(connectedPrinter);
  const [copiesText, setCopiesText] = useState('1');

  useEffect(() => {
    onIsPrintingChange?.(status === 'printing');
  }, [status, onIsPrintingChange]);

  useEffect(() => {
    if (FINISHED_STATUSES.has(status)) {
      onPrintFinished?.();
    }
  }, [status, onPrintFinished]);

  if (!image) {
    return null;
  }

  const copies = Math.max(1, Math.round(Number(copiesText)) || 1);
  const printing = status === 'printing';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Print</Text>

      {!connectedPrinter && (
        <Text style={[styles.warning, { color: colors.warning }]}>
          Connect a printer above to print.
        </Text>
      )}

      <View style={styles.row}>
        <Text style={[styles.copiesLabel, { color: colors.text }]}>
          Copies
        </Text>
        <TextInput
          value={copiesText}
          onChangeText={setCopiesText}
          keyboardType="number-pad"
          editable={!printing}
          style={[
            styles.copiesInput,
            { color: colors.text, borderColor: colors.border },
          ]}
        />
      </View>

      <View style={styles.row}>
        <Button
          label={printing ? `Printing ${currentCopy}/${totalCopies}…` : 'Print'}
          onPress={() => print(image, copies)}
          disabled={!connectedPrinter || printing}
          colors={colors}
        />
        {printing && <Button label="Cancel" onPress={cancel} colors={colors} />}
      </View>

      {printing && <ActivityIndicator style={styles.spinner} />}

      {status === 'error' && error && (
        <>
          <Text style={styles.error}>{error}</Text>
          <Button label="Retry" onPress={retry} colors={colors} />
        </>
      )}

      {status === 'success' && (
        <Text style={[styles.success, { color: colors.success }]}>
          Printed {totalCopies} {totalCopies === 1 ? 'copy' : 'copies'}.
        </Text>
      )}

      {status === 'cancelled' && (
        <Text style={{ color: colors.subtext }}>
          Cancelled after {currentCopy} of {totalCopies}.
        </Text>
      )}
    </View>
  );
});

interface ButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  colors: typeof lightColors;
}

function Button({ label, onPress, disabled, colors }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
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
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  copiesLabel: {
    fontWeight: '600',
  },
  copiesInput: {
    width: 60,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    textAlign: 'center',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  spinner: {
    marginBottom: 12,
  },
  error: {
    color: '#D32F2F',
    marginBottom: 12,
    textAlign: 'center',
  },
  success: {
    textAlign: 'center',
  },
});
