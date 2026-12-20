import { describe, expect, it } from 'vitest';
import { readOtp } from './otp-code';

describe('readOtp', () => {
  it('keeps typed digits, up to six', () => {
    expect(readOtp('12')).toBe('12');
    expect(readOtp('12a3')).toBe('123');
    expect(readOtp('1234567')).toBe('123456');
  });
  it('finds the code in a pasted message', () => {
    expect(readOtp('Kadi Sasa 2026: namba yako ni 482913.')).toBe('482913');
  });
  it('reads a code pasted with a space', () => {
    expect(readOtp('482 913')).toBe('482913');
  });
});
