import type { LabelSizePreset, PrintMargins } from './Settings';

export interface PickedImage {
  uri: string;
  width: number;
  height: number;
  mime: string;
  fileName?: string;
  fileSize?: number;
}

/** Print resolution in dots per inch, matching common Zebra thermal printheads. */
export type LabelDpi = 203 | 300;

export type RotationDegrees = 0 | 90 | 180 | 270;

/** Final binarization step: a hard cutoff, or Floyd-Steinberg error diffusion. */
export type DitherMode = 'threshold' | 'floyd-steinberg';

export interface ProcessingOptions {
  dpi: LabelDpi;
  rotation: RotationDegrees;
  mode: DitherMode;
  threshold: number;
  labelSize: LabelSizePreset;
  margins: PrintMargins;
  /** 100-200 (%). 100 fits the label exactly; higher zooms in. */
  scaling: number;
}

export interface ProcessedImage {
  uri: string;
  width: number;
  height: number;
  /** 1 bit per pixel, MSB first, each row padded to a whole byte - the
   * layout ZplGenerator's ^GFA field expects. A set bit prints black. */
  bitmap: Uint8Array;
}
