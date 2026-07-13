/** Hermes has no guaranteed TextEncoder global. ZplGenerator's output is
 * pure ASCII (ZPL commands plus hex digits and compression letters), so a
 * simple charCodeAt-based encoder is sufficient and dependency-free. */
export function asciiToBytes(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    // eslint-disable-next-line no-bitwise -- clamp to a byte, cheap and exact for ASCII input
    bytes[i] = text.charCodeAt(i) & 0xff;
  }
  return bytes;
}
