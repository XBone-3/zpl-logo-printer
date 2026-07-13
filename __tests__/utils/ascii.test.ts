import { asciiToBytes } from '../../src/utils/ascii';

describe('asciiToBytes', () => {
  it('encodes ASCII text to matching byte values', () => {
    expect(Array.from(asciiToBytes('^XA'))).toEqual([94, 88, 65]);
  });

  it('returns an empty buffer for an empty string', () => {
    expect(asciiToBytes('').length).toBe(0);
  });

  it('produces a buffer the same length as the input string', () => {
    const text = '^XA^PW812^LL1218^LS0^XZ';
    expect(asciiToBytes(text).length).toBe(text.length);
  });
});
