import { describe, expect, it } from 'vitest';
import { clampQrPct, qrSizeOf, QR_DEFAULT_PCT, QR_SIZE } from './custom-layout';

describe('QR element size', () => {
  it('defaults to the classic 110px QR', () => {
    expect(qrSizeOf({})).toBe(QR_SIZE);
    expect(QR_DEFAULT_PCT).toBeCloseTo(17.2, 1);
  });

  it('follows the element width (a % of the 640px card)', () => {
    expect(qrSizeOf({ width: 25 })).toBe(160);
    expect(qrSizeOf({ width: 50 })).toBe(320);
  });

  it('stays scannable and inside the card', () => {
    expect(qrSizeOf({ width: 2 })).toBe(64);
    expect(qrSizeOf({ width: 100 })).toBe(384);
    expect(clampQrPct(33.333)).toBe(33.3);
  });
});
