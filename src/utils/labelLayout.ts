import type { PrintMargins } from '../types/Settings';

export interface LabelLayoutInput {
  labelWidthInches: number;
  labelHeightInches: number;
  dpi: number;
  margins: PrintMargins;
  /** 100-200 (%). 100 fits the drawable area exactly; higher zooms in,
   * which can push content past the drawable area into the margins. */
  scaling: number;
  sourceWidth: number;
  sourceHeight: number;
}

export interface LabelLayout {
  /** Full label size in dots - what the label canvas must be allocated at. */
  canvasWidth: number;
  canvasHeight: number;
  /** Where to draw the source image within that canvas, contain-fit and
   * centered inside the margin-reduced drawable area. */
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

/** Pure geometry for placing a source image onto a label canvas, honoring
 * margins and a user scaling factor. Kept dependency-free (no Skia) so it
 * can be unit tested directly; ImageProcessingService.fitToLabel() is the
 * only caller and does the actual pixel drawing. */
export function computeLabelLayout(input: LabelLayoutInput): LabelLayout {
  const canvasWidth = Math.round(input.labelWidthInches * input.dpi);
  const canvasHeight = Math.round(input.labelHeightInches * input.dpi);

  const marginLeft = Math.round(input.margins.left * input.dpi);
  const marginRight = Math.round(input.margins.right * input.dpi);
  const marginTop = Math.round(input.margins.top * input.dpi);
  const marginBottom = Math.round(input.margins.bottom * input.dpi);

  const availableWidth = Math.max(1, canvasWidth - marginLeft - marginRight);
  const availableHeight = Math.max(1, canvasHeight - marginTop - marginBottom);

  const containScale = Math.min(
    availableWidth / input.sourceWidth,
    availableHeight / input.sourceHeight,
  );
  const scale = containScale * (input.scaling / 100);

  const drawWidth = input.sourceWidth * scale;
  const drawHeight = input.sourceHeight * scale;

  const drawX = marginLeft + (availableWidth - drawWidth) / 2;
  const drawY = marginTop + (availableHeight - drawHeight) / 2;

  return { canvasWidth, canvasHeight, drawX, drawY, drawWidth, drawHeight };
}
