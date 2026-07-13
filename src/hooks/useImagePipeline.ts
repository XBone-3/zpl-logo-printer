import { useCallback, useState } from 'react';
import { processImage } from '../services/ImageProcessingService';
import { DEFAULT_PRINT_SETTINGS } from '../types/Settings';
import type { LabelSizePreset, PrintMargins } from '../types/Settings';
import type {
  DitherMode,
  LabelDpi,
  ProcessedImage,
  RotationDegrees,
} from '../types/Image';

const DEFAULT_THRESHOLD = 128;

export interface ImageLayoutOptions {
  labelSize: LabelSizePreset;
  margins: PrintMargins;
  /** 100-200 (%). 100 fits the label exactly; higher zooms in. */
  scaling: number;
}

const DEFAULT_LAYOUT_OPTIONS: ImageLayoutOptions = {
  labelSize: DEFAULT_PRINT_SETTINGS.labelSize,
  margins: DEFAULT_PRINT_SETTINGS.margins,
  scaling: DEFAULT_PRINT_SETTINGS.scaling,
};

export function useImagePipeline() {
  const [dpi, setDpi] = useState<LabelDpi>(203);
  const [rotation, setRotation] = useState<RotationDegrees>(0);
  const [mode, setMode] = useState<DitherMode>('floyd-steinberg');
  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(
    null,
  );
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rotate = useCallback(() => {
    setRotation(prev => ((prev + 90) % 360) as RotationDegrees);
  }, []);

  const run = useCallback(
    async (uri: string, layout: ImageLayoutOptions = DEFAULT_LAYOUT_OPTIONS) => {
      setProcessing(true);
      setError(null);
      try {
        const result = await processImage(uri, {
          dpi,
          rotation,
          mode,
          threshold: DEFAULT_THRESHOLD,
          labelSize: layout.labelSize,
          margins: layout.margins,
          scaling: layout.scaling,
        });
        setProcessedImage(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to process image.';
        setError(message);
      } finally {
        setProcessing(false);
      }
    },
    [dpi, rotation, mode],
  );

  const reset = useCallback(() => {
    setProcessedImage(null);
    setError(null);
  }, []);

  return {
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
  };
}
