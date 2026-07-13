import React from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useSettings } from './useSettings';
import type { LabelSizePreset, PrintOrientation } from '../../types/Settings';

const MARGIN_STEP_INCHES = 0.1;
const MARGIN_LABELS: Array<{ key: 'top' | 'bottom' | 'left' | 'right'; label: string }> = [
  { key: 'top', label: 'Top' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'left', label: 'Left' },
  { key: 'right', label: 'Right' },
];

export const SettingsScreen = React.memo(function () {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const { settings, update, resetToDefaults } = useSettings();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Print Settings</Text>

      <Stepper
        label="Darkness"
        value={settings.darkness}
        min={0}
        max={15}
        onChange={darkness => update({ darkness })}
        colors={colors}
      />

      <Stepper
        label="Speed (in/s)"
        value={settings.speed}
        min={1}
        max={14}
        onChange={speed => update({ speed })}
        colors={colors}
      />

      <View style={styles.row}>
        <OptionButton
          label="Normal"
          active={settings.orientation === 'normal'}
          onPress={() => update({ orientation: 'normal' as PrintOrientation })}
          colors={colors}
        />
        <OptionButton
          label="Inverted"
          active={settings.orientation === 'inverted'}
          onPress={() => update({ orientation: 'inverted' as PrintOrientation })}
          colors={colors}
        />
      </View>

      <View style={styles.row}>
        <OptionButton
          label="4×6 Label"
          active={settings.labelSize === '4x6'}
          onPress={() => update({ labelSize: '4x6' as LabelSizePreset })}
          colors={colors}
        />
        <OptionButton
          label="4×8 Label"
          active={settings.labelSize === '4x8'}
          onPress={() => update({ labelSize: '4x8' as LabelSizePreset })}
          colors={colors}
        />
      </View>

      <Stepper
        label="Scaling (%)"
        value={settings.scaling}
        min={100}
        max={200}
        step={5}
        onChange={scaling => update({ scaling })}
        colors={colors}
      />

      <Text style={[styles.subheading, { color: colors.text }]}>
        Margins (inches)
      </Text>
      {MARGIN_LABELS.map(({ key, label }) => (
        <Stepper
          key={key}
          label={label}
          value={settings.margins[key]}
          min={0}
          max={2}
          step={MARGIN_STEP_INCHES}
          precision={1}
          onChange={value =>
            update({ margins: { ...settings.margins, [key]: value } })
          }
          colors={colors}
        />
      ))}

      <OptionButton
        label="Reset to Defaults"
        active={false}
        onPress={resetToDefaults}
        colors={colors}
      />
    </View>
  );
});

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  precision?: number;
  onChange: (value: number) => void;
  colors: typeof lightColors;
}

function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  precision = 0,
  onChange,
  colors,
}: StepperProps) {
  const clamp = (next: number) => {
    const rounded = Number(Math.min(max, Math.max(min, next)).toFixed(precision));
    return rounded;
  };
  const displayValue = value.toFixed(precision);

  return (
    <View style={styles.stepperRow}>
      <Text style={[styles.stepperLabel, { color: colors.text }]}>{label}</Text>
      <View style={styles.stepperControls}>
        <StepperButton
          symbol="-"
          onPress={() => onChange(clamp(value - step))}
          disabled={value <= min}
          colors={colors}
        />
        <Text style={[styles.stepperValue, { color: colors.text }]}>
          {displayValue}
        </Text>
        <StepperButton
          symbol="+"
          onPress={() => onChange(clamp(value + step))}
          disabled={value >= max}
          colors={colors}
        />
      </View>
    </View>
  );
}

interface StepperButtonProps {
  symbol: string;
  onPress: () => void;
  disabled?: boolean;
  colors: typeof lightColors;
}

function StepperButton({ symbol, onPress, disabled, colors }: StepperButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.stepperButton,
        {
          backgroundColor: colors.buttonBackground,
          opacity: pressed || disabled ? 0.4 : 1,
        },
      ]}>
      <Text style={[styles.buttonText, { color: colors.buttonText }]}>{symbol}</Text>
    </Pressable>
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
          backgroundColor: active
            ? colors.buttonActiveBackground
            : colors.buttonBackground,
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
  buttonBackground: '#111111',
  buttonText: '#FFFFFF',
  buttonActiveBackground: '#0057B8',
  buttonActiveText: '#FFFFFF',
};

const darkColors = {
  background: '#111111',
  text: '#FFFFFF',
  subtext: '#AAAAAA',
  buttonBackground: '#FFFFFF',
  buttonText: '#111111',
  buttonActiveBackground: '#5AA9FF',
  buttonActiveText: '#111111',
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
  subheading: {
    fontSize: 15,
    fontWeight: '600',
    alignSelf: 'flex-start',
    marginTop: 8,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  stepperLabel: {
    fontSize: 15,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    minWidth: 40,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
  },
});
