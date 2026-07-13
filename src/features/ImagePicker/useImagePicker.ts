import { useCallback, useState } from 'react';
import {
  launchCamera,
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useCameraPermission } from '../../hooks/usePermissions';
import type { PickedImage } from '../../types/Image';

// Placeholder crop target; the real 4x6 label aspect ratio and DPI handling
// arrives with the Phase 3 image processing pipeline.
const CROP_WIDTH = 1200;
const CROP_HEIGHT = 1800;

export function useImagePicker() {
  const [image, setImage] = useState<PickedImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { requestCameraPermission } = useCameraPermission();

  const handleResponse = useCallback((response: ImagePickerResponse) => {
    if (response.didCancel) {
      return;
    }
    if (response.errorCode) {
      setError(response.errorMessage ?? 'Unable to select image.');
      return;
    }
    const asset = response.assets?.[0];
    if (!asset?.uri) {
      setError('No image was selected.');
      return;
    }
    setImage({
      uri: asset.uri,
      width: asset.width ?? 0,
      height: asset.height ?? 0,
      mime: asset.type ?? 'image/jpeg',
      fileName: asset.fileName,
      fileSize: asset.fileSize,
    });
  }, []);

  const pickFromGallery = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      handleResponse(response);
    } finally {
      setLoading(false);
    }
  }, [handleResponse]);

  const captureFromCamera = useCallback(async () => {
    setError(null);
    const granted = await requestCameraPermission();
    if (!granted) {
      setError('Camera permission was denied.');
      return;
    }
    setLoading(true);
    try {
      const response = await launchCamera({
        mediaType: 'photo',
        saveToPhotos: false,
      });
      handleResponse(response);
    } finally {
      setLoading(false);
    }
  }, [handleResponse, requestCameraPermission]);

  const cropImage = useCallback(async () => {
    if (!image) {
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const cropped = await ImageCropPicker.openCropper({
        mediaType: 'photo',
        path: image.uri,
        width: CROP_WIDTH,
        height: CROP_HEIGHT,
        cropperToolbarTitle: 'Crop Image',
        freeStyleCropEnabled: true,
      });
      setImage({
        uri: cropped.path,
        width: cropped.width,
        height: cropped.height,
        mime: cropped.mime,
        fileSize: cropped.size,
      });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'E_PICKER_CANCELLED') {
        const message = err instanceof Error ? err.message : 'Unable to crop image.';
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [image]);

  const reset = useCallback(() => {
    setImage(null);
    setError(null);
  }, []);

  return {
    image,
    loading,
    error,
    pickFromGallery,
    captureFromCamera,
    cropImage,
    reset,
  };
}
