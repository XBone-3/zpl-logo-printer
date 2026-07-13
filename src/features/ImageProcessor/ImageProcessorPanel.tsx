import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { useImagePipeline } from '../../hooks/useImagePipeline';
import { useSettings } from '../Settings/useSettings';
import type { PickedImage, ProcessedImage } from '../../types/Image';

interface ImageProcessorPanelProps {
  image: PickedImage | null;
  onProcessed?: (image: ProcessedImage | null) => void;
}

export const ImageProcessorPanel = React.memo(function ({
  image,
  onProcessed,
}: ImageProcessorPanelProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const {
    dpi,
    setDpi,
    rotation,
    rotate,
    mode,
    setMode,
    processedImage,
    processing,
    error,
    run,
    reset,
  } = useImagePipeline();
  const { settings } = useSettings();

  useEffect(() => {
    reset();
  }, [image, reset]);

  useEffect(() => {
    onProcessed?.(processedImage);
  }, [processedImage, onProcessed]);

  if (!image) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        Process for Label
      </Text>

      <View style={styles.row}>
        <OptionButton
          label="203 DPI"
          active={dpi === 203}
          onPress={() => setDpi(203)}
          colors={colors}
        />
        <OptionButton
          label="300 DPI"
          active={dpi === 300}
          onPress={() => setDpi(300)}
          colors={colors}
        />
      </View>

      <View style={styles.row}>
        <OptionButton
          label="Dither"
          active={mode === 'floyd-steinberg'}
          onPress={() => setMode('floyd-steinberg')}
          colors={colors}
        />
        <OptionButton
          label="Threshold"
          active={mode === 'threshold'}
          onPress={() => setMode('threshold')}
          colors={colors}
        />
      </View>

      <View style={styles.row}>
        <OptionButton
          label={`Rotate (${rotation}°)`}
          active={false}
          onPress={rotate}
          colors={colors}
        />
        <OptionButton
          label="Process"
          active={false}
          onPress={() =>
            run(image.uri, {
              labelSize: settings.labelSize,
              margins: settings.margins,
              scaling: settings.scaling,
            })
          }
          disabled={processing}
          colors={colors}
        />
      </View>

      {processing && <ActivityIndicator style={styles.spinner} />}
      {error && <Text style={styles.error}>{error}</Text>}

      {processedImage && (
        <>
          <Image
            source={{ uri: processedImage.uri }}
            style={styles.preview}
            resizeMode="contain"
          />
          <Text style={{ color: colors.subtext }}>
            {processedImage.width} × {processedImage.height}px
          </Text>
        </>
      )}
    </View>
  );
});

interface OptionButtonProps {
  label: string;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
  colors: typeof lightColors;
}

function OptionButton({
  label,
  active,
  onPress,
  disabled,
  colors,
}: OptionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: active
            ? colors.buttonActiveBackground
            : colors.buttonBackground,
          opacity: pressed || disabled ? 0.6 : 1,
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
  spinner: {
    marginVertical: 16,
  },
  error: {
    color: '#D32F2F',
    marginBottom: 16,
    textAlign: 'center',
  },
  preview: {
    width: '100%',
    height: 400,
    marginTop: 8,
    backgroundColor: '#EEEEEE',
  },
});
