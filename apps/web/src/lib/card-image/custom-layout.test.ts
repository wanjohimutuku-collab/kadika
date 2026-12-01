import { describe, expect, it } from 'vitest';
import {
  clampQrPct,
  elementText,
  qrSizeOf,
  QR_DEFAULT_PCT,
  QR_SIZE,
  type CardTextContext,
} from './custom-layout';

describe('guest element text', () => {
  const ctx = (locale: 'sw' | 'en'): CardTextContext => ({
    locale,
    eyebrow: '',
    couple: '',
    title: '',
    message: '',
    footer: '',
    guestName: 'Mama Neema',
    dateLine: '',
    venue: '',
    dress: '',
    sender: '',
    phone: '',
  });

  it('prints the guest name with no "Invitation for" prefix in every locale', () => {
    const el = { id: 'g', type: 'guest', x: 50, y: 50 } as const;
    expect(elementText(el, ctx('en'))).toBe('Mama Neema');
    expect(elementText(el, ctx('sw'))).toBe('Mama Neema');
  });
});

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
