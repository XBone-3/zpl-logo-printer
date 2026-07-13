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
import { useImagePicker } from './useImagePicker';
import type { PickedImage } from '../../types/Image';

interface ImageSelectorProps {
  onImageChange?: (image: PickedImage | null) => void;
}

export const ImageSelector = React.memo(function ({
  onImageChange,
}: ImageSelectorProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  const {
    image,
    loading,
    error,
    pickFromGallery,
    captureFromCamera,
    cropImage,
    reset,
  } = useImagePicker();

  useEffect(() => {
    onImageChange?.(image);
  }, [image, onImageChange]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        Select an Image
      </Text>

      {image ? (
        <Image
          source={{ uri: image.uri }}
          style={styles.preview}
          resizeMode="contain"
        />
      ) : (
        <View style={[styles.placeholder, { borderColor: colors.border }]}>
          <Text style={{ color: colors.subtext }}>No image selected</Text>
        </View>
      )}

      {loading && <ActivityIndicator style={styles.spinner} />}
      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.row}>
        <PickerButton
          label="Gallery"
          onPress={pickFromGallery}
          disabled={loading}
          colors={colors}
        />
        <PickerButton
          label="Camera"
          onPress={captureFromCamera}
          disabled={loading}
          colors={colors}
        />
      </View>

      {image && (
        <View style={styles.row}>
          <PickerButton
            label="Crop"
            onPress={cropImage}
            disabled={loading}
            colors={colors}
          />
          <PickerButton
            label="Clear"
            onPress={reset}
            disabled={loading}
            colors={colors}
          />
        </View>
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
        styles.button,
        { backgroundColor: colors.buttonBackground, opacity: pressed || disabled ? 0.6 : 1 },
      ]}>
      <Text style={[styles.buttonText, { color: colors.buttonText }]}>{label}</Text>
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
};

const darkColors = {
  background: '#111111',
  text: '#FFFFFF',
  subtext: '#AAAAAA',
  border: '#444444',
  buttonBackground: '#FFFFFF',
  buttonText: '#111111',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  preview: {
    width: '100%',
    height: 300,
    marginBottom: 16,
  },
  placeholder: {
    width: '100%',
    height: 300,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  spinner: {
    marginBottom: 16,
  },
  error: {
    color: '#D32F2F',
    marginBottom: 16,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
