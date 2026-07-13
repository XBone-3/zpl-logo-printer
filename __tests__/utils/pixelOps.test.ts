import {
  applyThreshold,
  floydSteinbergDither,
  toGrayscale,
} from '../../src/utils/pixelOps';

function rgba(...pixels: Array<[number, number, number, number]>): Uint8Array {
  return new Uint8Array(pixels.flat());
}

describe('toGrayscale', () => {
  it('applies the standard luminance weights (0.299R + 0.587G + 0.114B)', () => {
    const pixels = rgba([100, 200, 50, 255]);

    toGrayscale(pixels);

    const expected = Math.round(0.299 * 100 + 0.587 * 200 + 0.114 * 50);
    expect(pixels[0]).toBe(expected);
    expect(pixels[1]).toBe(expected);
    expect(pixels[2]).toBe(expected);
  });

  it('forces full opacity regardless of the source alpha', () => {
    const pixels = rgba([10, 20, 30, 0]);

    toGrayscale(pixels);

    expect(pixels[3]).toBe(255);
  });

  it('leaves pure white and pure black unchanged', () => {
    const pixels = rgba([255, 255, 255, 255], [0, 0, 0, 255]);

    toGrayscale(pixels);

    expect(Array.from(pixels.slice(0, 3))).toEqual([255, 255, 255]);
    expect(Array.from(pixels.slice(4, 7))).toEqual([0, 0, 0]);
  });

  it('converts every pixel in a multi-pixel buffer', () => {
    const pixels = rgba([255, 255, 255, 255], [0, 0, 0, 255], [128, 128, 128, 255]);

    toGrayscale(pixels);

    expect(pixels[0]).toBe(255);
    expect(pixels[4]).toBe(0);
    expect(pixels[8]).toBe(128);
  });
});

describe('applyThreshold', () => {
  it('turns values at or above the threshold fully white', () => {
    const pixels = rgba([128, 128, 128, 255]);

    applyThreshold(pixels, 128);

    expect(Array.from(pixels.slice(0, 3))).toEqual([255, 255, 255]);
  });

  it('turns values below the threshold fully black', () => {
    const pixels = rgba([127, 127, 127, 255]);

    applyThreshold(pixels, 128);

    expect(Array.from(pixels.slice(0, 3))).toEqual([0, 0, 0]);
  });

  it('handles a threshold of 0 by making everything white', () => {
    const pixels = rgba([0, 0, 0, 255]);

    applyThreshold(pixels, 0);

    expect(Array.from(pixels.slice(0, 3))).toEqual([255, 255, 255]);
  });

  it('applies independently per pixel', () => {
    const pixels = rgba([200, 200, 200, 255], [50, 50, 50, 255]);

    applyThreshold(pixels, 128);

    expect(Array.from(pixels.slice(0, 3))).toEqual([255, 255, 255]);
    expect(Array.from(pixels.slice(4, 7))).toEqual([0, 0, 0]);
  });
});

describe('floydSteinbergDither', () => {
  it('produces only pure black or pure white output', () => {
    const width = 4;
    const height = 4;
    const pixels = new Uint8Array(width * height * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 100;
      pixels[i + 1] = 100;
      pixels[i + 2] = 100;
      pixels[i + 3] = 255;
    }

    floydSteinbergDither(pixels, width, height);

    for (let i = 0; i < pixels.length; i += 4) {
      expect([0, 255]).toContain(pixels[i]);
      expect(pixels[i]).toBe(pixels[i + 1]);
      expect(pixels[i]).toBe(pixels[i + 2]);
    }
  });

  it('renders a uniformly white image as fully white (no spurious dithering)', () => {
    const width = 3;
    const height = 3;
    const pixels = new Uint8Array(width * height * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 255;
      pixels[i + 1] = 255;
      pixels[i + 2] = 255;
      pixels[i + 3] = 255;
    }

    floydSteinbergDither(pixels, width, height);

    for (let i = 0; i < pixels.length; i += 4) {
      expect(pixels[i]).toBe(255);
    }
  });

  it('renders a uniformly black image as fully black (no spurious dithering)', () => {
    const width = 3;
    const height = 3;
    const pixels = new Uint8Array(width * height * 4);

    floydSteinbergDither(pixels, width, height);

    for (let i = 0; i < pixels.length; i += 4) {
      expect(pixels[i]).toBe(0);
    }
  });

  it('produces a mixed black/white pattern for mid-gray input (error diffusion is active)', () => {
    const width = 8;
    const height = 8;
    const pixels = new Uint8Array(width * height * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 128;
      pixels[i + 1] = 128;
      pixels[i + 2] = 128;
      pixels[i + 3] = 255;
    }

    floydSteinbergDither(pixels, width, height);

    let blackCount = 0;
    let whiteCount = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] === 0) {
        blackCount++;
      } else {
        whiteCount++;
      }
    }
    expect(blackCount).toBeGreaterThan(0);
    expect(whiteCount).toBeGreaterThan(0);
  });

  it('is deterministic for the same input', () => {
    const width = 5;
    const height = 5;
    const makePixels = () => {
      const p = new Uint8Array(width * height * 4);
      for (let i = 0; i < p.length; i += 4) {
        p[i] = (i / 4) % 256;
        p[i + 1] = p[i];
        p[i + 2] = p[i];
        p[i + 3] = 255;
      }
      return p;
    };

    const a = makePixels();
    const b = makePixels();
    floydSteinbergDither(a, width, height);
    floydSteinbergDither(b, width, height);

    expect(Array.from(a)).toEqual(Array.from(b));
  });
});
