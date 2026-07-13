export interface PrintMargins {
  /** Inches, applied on each side of the label content. */
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** ZPL ^PO print orientation: whether the whole label is flipped 180°,
 * useful for printers where media is loaded in reverse. */
export type PrintOrientation = 'normal' | 'inverted';

export type LabelSizePreset = '4x6' | '4x8';

export const LABEL_SIZE_DIMENSIONS: Record<
  LabelSizePreset,
  { widthInches: number; heightInches: number }
> = {
  '4x6': { widthInches: 4, heightInches: 6 },
  '4x8': { widthInches: 4, heightInches: 8 },
};

export interface PrintSettings {
  /** 0-15, printer darkness/intensity. */
  darkness: number;
  /** 1-14, inches per second. */
  speed: number;
  orientation: PrintOrientation;
  margins: PrintMargins;
  /** 100-200 (%). 100 = fit the label exactly; higher zooms in. */
  scaling: number;
  labelSize: LabelSizePreset;
}

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  darkness: 8,
  speed: 4,
  orientation: 'normal',
  margins: { top: 0, bottom: 0, left: 0, right: 0 },
  scaling: 100,
  labelSize: '4x6',
};
