import { compressZebraAscii, generateZpl } from '../../src/services/ZplGenerator';

/** Independent decoder for round-trip verification - inverts
 * compressZebraAscii without sharing any code with it, so a bug in one
 * is unlikely to be masked by a matching bug in the other. */
function decompressZebraAscii(compressed: string): string {
  const ones = 'GHIJKLMNOPQRSTUVWXY';
  const twenties = 'ghijklmnopqrstuvwxyz';
  let result = '';
  let i = 0;
  while (i < compressed.length) {
    let count = 0;
    while (i < compressed.length && twenties.includes(compressed[i])) {
      count += (twenties.indexOf(compressed[i]) + 1) * 20;
      i++;
    }
    if (i < compressed.length && ones.includes(compressed[i])) {
      count += ones.indexOf(compressed[i]) + 1;
      i++;
    }
    if (count > 0) {
      result += compressed[i].repeat(count);
      i++;
    } else {
      result += compressed[i];
      i++;
    }
  }
  return result;
}

describe('compressZebraAscii', () => {
  it('leaves runs below the compression threshold untouched', () => {
    expect(compressZebraAscii('AB')).toBe('AB');
    expect(compressZebraAscii('AA')).toBe('AA');
  });

  it('compresses a run of exactly 3 into a repeat-count prefix + digit', () => {
    expect(compressZebraAscii('000')).toBe('I0');
  });

  it('compresses a run of 7', () => {
    expect(compressZebraAscii('0000000')).toBe('M0');
  });

  it('compresses a run of exactly 20 using a single lowercase letter', () => {
    expect(compressZebraAscii('F'.repeat(20))).toBe('gF');
  });

  it('chains lowercase letters for runs over 400', () => {
    // 850 = 400 + 400 + 50, and 50 = 40 + 10.
    expect(compressZebraAscii('A'.repeat(850))).toBe('zzhPA');
  });

  it.each([
    'AABBCCDD',
    '000000000000FFFFFFFFFFFF',
    'A1B2C3D4E5F6',
    'F'.repeat(45),
    `${'0'.repeat(3)}1${'2'.repeat(500)}`,
  ])('round-trips through decompression: %s', hex => {
    expect(decompressZebraAscii(compressZebraAscii(hex))).toBe(hex);
  });

  it('is deterministic for the same input', () => {
    const hex = '00001111AAAABBBBCCCC0000000000000000';
    expect(compressZebraAscii(hex)).toBe(compressZebraAscii(hex));
  });

  it('reduces size for long runs', () => {
    const hex = '0'.repeat(300) + 'F'.repeat(300);
    expect(compressZebraAscii(hex).length).toBeLessThan(hex.length);
  });
});

describe('generateZpl', () => {
  it('produces a well-formed ZPL document with the expected fields', () => {
    const bitmap = new Uint8Array([0xff, 0x00, 0xff, 0x00]);
    const zpl = generateZpl({ width: 16, height: 2, bitmap });

    const lines = zpl.split('\n');
    expect(lines[0]).toBe('^XA');
    expect(lines[1]).toBe('^PW16');
    expect(lines[2]).toBe('^LL2');
    expect(lines[3]).toBe('^LS0');
    expect(lines[4]).toMatch(/^\^FO0,0\^GFA,4,4,2,.+\^FS$/);
    expect(lines[5]).toBe('^XZ');
  });

  it('embeds correctly hex-encoded, compressible pixel data', () => {
    const bitmap = new Uint8Array([0x00, 0x00, 0x00, 0xff]);
    const zpl = generateZpl({ width: 16, height: 2, bitmap });

    const match = zpl.match(/\^GFA,\d+,\d+,\d+,(.+)\^FS/);
    expect(match).not.toBeNull();
    expect(decompressZebraAscii(match![1])).toBe('000000FF');
  });

  it('reflects the bitmap dimensions in ^PW/^LL and the ^GFA byte counts', () => {
    const bytesPerRow = 5; // ceil(37 / 8)
    const height = 10;
    const bitmap = new Uint8Array(bytesPerRow * height);

    const zpl = generateZpl({ width: 37, height, bitmap });

    expect(zpl).toContain('^PW37');
    expect(zpl).toContain('^LL10');
    expect(zpl).toContain(
      `^GFA,${bytesPerRow * height},${bytesPerRow * height},${bytesPerRow},`,
    );
  });

  it('is deterministic: identical input produces identical output', () => {
    const options = {
      width: 16,
      height: 2,
      bitmap: new Uint8Array([0x12, 0x34, 0x56, 0x78]),
    };

    expect(generateZpl(options)).toBe(generateZpl(options));
  });

  it('omits all settings commands when no settings are given', () => {
    const bitmap = new Uint8Array([0xff, 0x00, 0xff, 0x00]);
    const zpl = generateZpl({ width: 16, height: 2, bitmap });

    expect(zpl).not.toContain('~SD');
    expect(zpl).not.toContain('^PR');
    expect(zpl).not.toContain('^PO');
  });

  it('emits ~SD with a zero-padded darkness ahead of ^XA', () => {
    const bitmap = new Uint8Array([0xff, 0x00, 0xff, 0x00]);
    const zpl = generateZpl({ width: 16, height: 2, bitmap }, { darkness: 8 });

    const lines = zpl.split('\n');
    expect(lines[0]).toBe('~SD08');
    expect(lines[1]).toBe('^XA');
  });

  it('emits ^PR for print speed inside the label format block', () => {
    const bitmap = new Uint8Array([0xff, 0x00, 0xff, 0x00]);
    const zpl = generateZpl({ width: 16, height: 2, bitmap }, { speed: 4 });

    expect(zpl).toContain('^PR4');
    expect(zpl.indexOf('^XA')).toBeLessThan(zpl.indexOf('^PR4'));
    expect(zpl.indexOf('^PR4')).toBeLessThan(zpl.indexOf('^XZ'));
  });

  it('emits ^POI for inverted orientation and ^PON for normal', () => {
    const bitmap = new Uint8Array([0xff, 0x00, 0xff, 0x00]);

    expect(
      generateZpl({ width: 16, height: 2, bitmap }, { orientation: 'inverted' }),
    ).toContain('^POI');
    expect(
      generateZpl({ width: 16, height: 2, bitmap }, { orientation: 'normal' }),
    ).toContain('^PON');
  });

  it('combines darkness, speed, and orientation together', () => {
    const bitmap = new Uint8Array([0xff, 0x00, 0xff, 0x00]);
    const zpl = generateZpl(
      { width: 16, height: 2, bitmap },
      { darkness: 15, speed: 14, orientation: 'inverted' },
    );

    expect(zpl.split('\n')).toEqual([
      '~SD15',
      '^XA',
      '^PW16',
      '^LL2',
      '^LS0',
      '^PR14',
      '^POI',
      expect.stringMatching(/^\^FO0,0\^GFA,4,4,2,.+\^FS$/),
      '^XZ',
    ]);
  });
});
