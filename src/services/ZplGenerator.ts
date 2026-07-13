/**
 * Converts a Phase 3 processed label bitmap into ZPL, using the ^GFA
 * (Graphic Field, ASCII hex) format with Zebra's standard ASCII
 * run-length compression scheme (ZPL II Programming Guide) to keep the
 * payload small enough to print quickly over Bluetooth/WiFi.
 */

/* eslint-disable no-bitwise -- hex-nibble splitting is inherently bit manipulation */

import type { PrintOrientation } from '../types/Settings';

const HEX_DIGITS = '0123456789ABCDEF';
/** Repeat counts 1-19. */
const REPEAT_ONES = 'GHIJKLMNOPQRSTUVWXY';
/** Repeat counts 20, 40, ..., 400 (in steps of 20). */
const REPEAT_TWENTIES = 'ghijklmnopqrstuvwxyz';
/** Below this run length, a repeat-count prefix never shrinks the output
 * (a prefix costs at least 1 char), so runs are left as literal digits. */
const MIN_RUN_TO_COMPRESS = 3;

function toHex(bytes: Uint8Array): string {
  const chars: string[] = new Array(bytes.length * 2);
  for (let i = 0; i < bytes.length; i++) {
    chars[i * 2] = HEX_DIGITS[bytes[i] >> 4];
    chars[i * 2 + 1] = HEX_DIGITS[bytes[i] & 0x0f];
  }
  return chars.join('');
}

function encodeRepeatCount(count: number): string {
  let result = '';
  let remaining = count;
  while (remaining >= 400) {
    result += 'z';
    remaining -= 400;
  }
  const twenties = Math.floor(remaining / 20);
  const ones = remaining % 20;
  if (twenties > 0) {
    result += REPEAT_TWENTIES[twenties - 1];
  }
  if (ones > 0) {
    result += REPEAT_ONES[ones - 1];
  }
  return result;
}

/** Zebra's ASCII run-length compression: runs of MIN_RUN_TO_COMPRESS+
 * identical hex digits collapse to a repeat-count prefix plus the digit,
 * e.g. seven zeros ("0000000") becomes "I0". */
export function compressZebraAscii(hex: string): string {
  const parts: string[] = [];
  let i = 0;
  while (i < hex.length) {
    const char = hex[i];
    let runLength = 1;
    while (i + runLength < hex.length && hex[i + runLength] === char) {
      runLength++;
    }
    parts.push(
      runLength >= MIN_RUN_TO_COMPRESS
        ? encodeRepeatCount(runLength) + char
        : char.repeat(runLength),
    );
    i += runLength;
  }
  return parts.join('');
}

export interface ZplBitmap {
  width: number;
  height: number;
  bitmap: Uint8Array;
}

export interface ZplPrinterSettings {
  /** 0-15, printer darkness/intensity. Omit to leave the printer's current setting untouched. */
  darkness?: number;
  /** 1-14, inches per second. Omit to leave the printer's current setting untouched. */
  speed?: number;
  orientation?: PrintOrientation;
}

/** Generates ZPL for a processed label bitmap. Deterministic: identical
 * input always produces byte-identical output. `settings` is optional so
 * existing callers that only care about the bitmap are unaffected. */
export function generateZpl(
  { width, height, bitmap }: ZplBitmap,
  settings?: ZplPrinterSettings,
): string {
  const bytesPerRow = Math.ceil(width / 8);
  const totalBytes = bytesPerRow * height;
  const compressedData = compressZebraAscii(toHex(bitmap));

  const lines: string[] = [];
  // ~SD is a standalone "immediate" command, sent ahead of the ^XA...^XZ
  // label format block rather than nested inside it.
  if (settings?.darkness != null) {
    lines.push(`~SD${String(settings.darkness).padStart(2, '0')}`);
  }

  lines.push('^XA', `^PW${width}`, `^LL${height}`, '^LS0');

  if (settings?.speed != null) {
    lines.push(`^PR${settings.speed}`);
  }
  if (settings?.orientation === 'inverted') {
    lines.push('^POI');
  } else if (settings?.orientation === 'normal') {
    lines.push('^PON');
  }

  lines.push(
    `^FO0,0^GFA,${totalBytes},${totalBytes},${bytesPerRow},${compressedData}^FS`,
    '^XZ',
  );

  return lines.join('\n');
}
