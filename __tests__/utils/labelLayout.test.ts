import { computeLabelLayout } from '../../src/utils/labelLayout';

const noMargins = { top: 0, bottom: 0, left: 0, right: 0 };

describe('computeLabelLayout', () => {
  it('sizes the canvas from label inches and dpi', () => {
    const layout = computeLabelLayout({
      labelWidthInches: 4,
      labelHeightInches: 6,
      dpi: 203,
      margins: noMargins,
      scaling: 100,
      sourceWidth: 100,
      sourceHeight: 100,
    });

    expect(layout.canvasWidth).toBe(812);
    expect(layout.canvasHeight).toBe(1218);
  });

  it('contain-fits and centers a square source with no margins', () => {
    const layout = computeLabelLayout({
      labelWidthInches: 4,
      labelHeightInches: 6,
      dpi: 100,
      margins: noMargins,
      scaling: 100,
      sourceWidth: 100,
      sourceHeight: 100,
    });

    // 4x6 @ 100dpi = 400x600 canvas; a square source is limited by the
    // narrower width dimension, so it fills the width and is centered vertically.
    expect(layout.drawWidth).toBe(400);
    expect(layout.drawHeight).toBe(400);
    expect(layout.drawX).toBe(0);
    expect(layout.drawY).toBe(100);
  });

  it('shrinks the drawable area by the margins on each side', () => {
    const layout = computeLabelLayout({
      labelWidthInches: 4,
      labelHeightInches: 6,
      dpi: 100,
      margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 },
      scaling: 100,
      sourceWidth: 100,
      sourceHeight: 100,
    });

    // Drawable area shrinks to 300x500; square source is limited by width again.
    expect(layout.drawWidth).toBe(300);
    expect(layout.drawHeight).toBe(300);
    expect(layout.drawX).toBe(50);
    expect(layout.drawY).toBe(150);
  });

  it('scales beyond contain-fit when scaling is above 100%', () => {
    const layout = computeLabelLayout({
      labelWidthInches: 4,
      labelHeightInches: 6,
      dpi: 100,
      margins: noMargins,
      scaling: 200,
      sourceWidth: 100,
      sourceHeight: 100,
    });

    expect(layout.drawWidth).toBe(800);
    expect(layout.drawHeight).toBe(800);
  });

  it('preserves aspect ratio for a non-square source', () => {
    const layout = computeLabelLayout({
      labelWidthInches: 4,
      labelHeightInches: 6,
      dpi: 100,
      margins: noMargins,
      scaling: 100,
      sourceWidth: 200,
      sourceHeight: 100,
    });

    // 400x600 canvas; 2:1 source is limited by width (400/200=2 vs 600/100=6).
    expect(layout.drawWidth).toBe(400);
    expect(layout.drawHeight).toBe(200);
    expect(layout.drawX).toBe(0);
    expect(layout.drawY).toBe(200);
  });
});
