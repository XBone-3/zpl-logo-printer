/* eslint-disable no-bitwise -- bit-packing pixels into bytes is inherently bit manipulation */

const BLACK_THRESHOLD = 128;

/** Packs a binarized RGBA pixel buffer (as produced by
 * ImageProcessingService, where each channel is already 0 or 255) into a
 * 1-bit-per-pixel bitmap: MSB first, each row padded to a whole byte. This
 * is the exact layout ZPL's ^GFA graphic field expects, where a set bit
 * prints black. */
export function packBitmap(
  pixels: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  const bytesPerRow = Math.ceil(width / 8);
  const packed = new Uint8Array(bytesPerRow * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * bytesPerRow;
    const pixelRowOffset = y * width * 4;
    for (let x = 0; x < width; x++) {
      const isBlack = pixels[pixelRowOffset + x * 4] < BLACK_THRESHOLD;
      if (isBlack) {
        packed[rowOffset + (x >> 3)] |= 0x80 >> x % 8;
      }
    }
  }

  return packed;
}
