import { describe, expect, it } from 'vitest';
import { countryHintFor, inferSignInCountry } from './signin-country';

describe('countryHintFor', () => {
  it('switches to Kenya when a Kenyan number typed under Tanzania is undeliverable', () => {
    expect(countryHintFor('undeliverable', '799 000 111', 'TZ')).toEqual({
      kind: 'switch',
      country: 'KE',
    });
  });

  it('only suggests the other country when Firebase refused the attempt', () => {
    expect(countryHintFor('blocked', '0799 000 111', 'TZ')).toEqual({
      kind: 'suggest',
      country: 'KE',
    });
  });

  it('gives no hint for other failures, international numbers or "Other country"', () => {
    expect(countryHintFor('too_many', '799 000 111', 'TZ')).toBeUndefined();
    expect(countryHintFor('failed', '799 000 111', 'TZ')).toBeUndefined();
    expect(countryHintFor('blocked', '+255 799 000 111', 'TZ')).toBeUndefined();
    expect(countryHintFor('undeliverable', '799 000 111', 'OTHER')).toBeUndefined();
  });
});

describe('inferSignInCountry', () => {
  it('switches TZ to KE for unambiguous Kenyan prefixes', () => {
    for (const num of [
      '797 522 828',
      '0797 522 828',
      '0722 123 456',
      '0701 123 456',
      '0112 123 456',
    ]) {
      expect(inferSignInCountry(num, 'TZ')).toBe('KE');
    }
  });

  it('keeps shared prefixes on Tanzania', () => {
    for (const num of ['0712 345 678', '0754 123 456', '0788 123 456']) {
      expect(inferSignInCountry(num, 'TZ')).toBeUndefined();
    }
  });

  it('switches KE to TZ for Tanzanian 06xx prefixes', () => {
    expect(inferSignInCountry('0655 123 456', 'KE')).toBe('TZ');
    expect(inferSignInCountry('688 123 456', 'KE')).toBe('TZ');
  });

  it('detects explicit +254 and +255 dial codes', () => {
    expect(inferSignInCountry('+254 712 345 678', 'TZ')).toBe('KE');
    expect(inferSignInCountry('+255 712 345 678', 'KE')).toBe('TZ');
    expect(inferSignInCountry('+254 712 345 678', 'KE')).toBeUndefined();
  });

  it('returns undefined when country is OTHER', () => {
    expect(inferSignInCountry('0797 522 828', 'OTHER')).toBeUndefined();
  });
});
