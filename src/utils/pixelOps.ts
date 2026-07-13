const DITHER_MIDPOINT = 128;

/** In-place luminance grayscale conversion of an RGBA buffer (Skia's
 * RGBA_8888 layout). Kept dependency-free so it's unit-testable without
 * mocking Skia; ImageProcessingService is the only caller. */
export function toGrayscale(pixels: Uint8Array): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const gray = Math.round(
      0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2],
    );
    pixels[i] = gray;
    pixels[i + 1] = gray;
    pixels[i + 2] = gray;
    pixels[i + 3] = 255;
  }
}

/** In-place hard-cutoff binarization of an RGBA buffer: values at or above
 * `threshold` become white, below become black. */
export function applyThreshold(pixels: Uint8Array, threshold: number): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const value = pixels[i] >= threshold ? 255 : 0;
    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
  }
}

/** Classic error-diffusion dithering: each pixel's quantization error is
 * pushed onto its unprocessed neighbors, producing the stippled pattern
 * thermal printers reproduce far better than a hard threshold. Operates
 * in-place on an RGBA buffer. */
export function floydSteinbergDither(
  pixels: Uint8Array,
  width: number,
  height: number,
): void {
  const gray = new Float32Array(width * height);
  for (let p = 0, i = 0; p < gray.length; p++, i += 4) {
    gray[p] = pixels[i];
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const oldValue = gray[idx];
      const newValue = oldValue < DITHER_MIDPOINT ? 0 : 255;
      const error = oldValue - newValue;
      gray[idx] = newValue;

      if (x + 1 < width) {
        gray[idx + 1] += (error * 7) / 16;
      }
      if (y + 1 < height) {
        if (x > 0) {
          gray[idx + width - 1] += (error * 3) / 16;
        }
        gray[idx + width] += (error * 5) / 16;
        if (x + 1 < width) {
          gray[idx + width + 1] += (error * 1) / 16;
        }
      }
    }
  }

  for (let p = 0, i = 0; p < gray.length; p++, i += 4) {
    const value = gray[p] < DITHER_MIDPOINT ? 0 : 255;
    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
  }
}
