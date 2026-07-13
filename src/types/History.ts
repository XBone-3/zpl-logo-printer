import type { LabelSizePreset, PrintOrientation } from './Settings';

export type PrintHistoryStatus = 'success' | 'error' | 'cancelled';

export interface PrintHistoryEntry {
  id: string;
  /** Milliseconds since epoch (Date.now()). */
  timestamp: number;
  previewUri: string;
  imageWidth: number;
  imageHeight: number;
  /** Base64-encoded packed 1bpp bitmap (ZplGenerator's ^GFA layout) so a
   * reprint doesn't require re-selecting and re-processing the source image. */
  bitmapBase64: string;
  printerName: string;
  printerAddress: string;
  copies: number;
  status: PrintHistoryStatus;
  darkness: number;
  speed: number;
  orientation: PrintOrientation;
  labelSize: LabelSizePreset;
}
