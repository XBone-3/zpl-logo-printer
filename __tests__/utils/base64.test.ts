import { decodeBase64, encodeBase64 } from '../../src/utils/base64';

function fromString(text: string): Uint8Array {
  return Uint8Array.from(text.split('').map(char => char.charCodeAt(0)));
}

describe('encodeBase64', () => {
  it('returns an empty string for empty input', () => {
    expect(encodeBase64(new Uint8Array())).toBe('');
  });

  it('pads a single trailing byte with ==', () => {
    expect(encodeBase64(fromString('M'))).toBe('TQ==');
  });

  it('pads two trailing bytes with =', () => {
    expect(encodeBase64(fromString('Ma'))).toBe('TWE=');
  });

  it('encodes a full 3-byte group with no padding', () => {
    expect(encodeBase64(fromString('Man'))).toBe('TWFu');
  });

  it('encodes a longer, non-multiple-of-3 payload', () => {
    expect(encodeBase64(fromString('^XA'))).toBe('XlhB');
  });
});

describe('decodeBase64', () => {
  it('returns an empty buffer for an empty string', () => {
    expect(decodeBase64('').length).toBe(0);
  });

  it('decodes a single padded byte', () => {
    expect(Array.from(decodeBase64('TQ=='))).toEqual(Array.from(fromString('M')));
  });

  it('decodes a full 3-byte group', () => {
    expect(Array.from(decodeBase64('TWFu'))).toEqual(Array.from(fromString('Man')));
  });

  it('round-trips arbitrary bytes through encode/decode', () => {
    const original = Uint8Array.from([0, 1, 2, 94, 88, 65, 255, 128, 17]);
    expect(Array.from(decodeBase64(encodeBase64(original)))).toEqual(
      Array.from(original),
    );
  });
});
