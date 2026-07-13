import { packBitmap } from '../../src/utils/bitmap';

function makePixel(isBlack: boolean): number[] {
  const value = isBlack ? 0 : 255;
  return [value, value, value, 255];
}

function makeRow(pattern: boolean[]): number[] {
  return pattern.flatMap(makePixel);
}

describe('packBitmap', () => {
  it('packs an alternating black/white row into MSB-first bits', () => {
    const pixels = new Uint8Array(
      makeRow([true, false, true, false, true, false, true, false]),
    );

    const packed = packBitmap(pixels, 8, 1);

    expect(Array.from(packed)).toEqual([0xaa]);
  });

  it('pads a row to a whole byte when width is not a multiple of 8', () => {
    const pixels = new Uint8Array(makeRow([true, true, true]));

    const packed = packBitmap(pixels, 3, 1);

    expect(packed.length).toBe(1);
    expect(packed[0]).toBe(0b11100000);
  });

  it('produces one row of packed bytes per image row', () => {
    const pixels = new Uint8Array([
      ...makeRow([true, false]),
      ...makeRow([false, true]),
    ]);

    const packed = packBitmap(pixels, 2, 2);

    expect(packed.length).toBe(2);
    expect(packed[0]).toBe(0b10000000);
    expect(packed[1]).toBe(0b01000000);
  });

  it('treats values below 128 as black and 128+ as white', () => {
    const pixels = new Uint8Array([127, 127, 127, 255, 128, 128, 128, 255]);

    const packed = packBitmap(pixels, 2, 1);

    expect(packed[0]).toBe(0b10000000);
  });

  it('produces an all-zero bitmap for an all-white image', () => {
    const pixels = new Uint8Array(makeRow([false, false, false, false]));

    const packed = packBitmap(pixels, 4, 1);

    expect(Array.from(packed)).toEqual([0x00]);
  });
});
