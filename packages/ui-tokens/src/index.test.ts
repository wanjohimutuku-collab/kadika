import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import { tokensCss } from './css';
import { darkColors, gateColors, lightColors } from './index';
import { themeContrastIssues, themeIds, themes } from './themes';
import {
  autoFixPaletteContrast,
  buildLinearGradient,
  CARD_GRADIENT_PRESETS,
  COLOR_PALETTE_PRESETS,
  generatePaletteFromColor,
  isDarkHex,
  mixHex,
  normalizeHex,
  paletteContrastIssues,
  readableTextOn,
  resolvePalette,
  sanitizeOverrides,
} from './palette';

describe('ui tokens', () => {
  it('defines the same tokens in light and dark', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });
  it('uses the Kadisasa brand primary', () => {
    expect(lightColors.primary).toBe('#C81018');
  });
  it('tokens.css is in sync with the TS tokens', () => {
    const file = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8');
    expect(file).toBe(tokensCss());
  });
});

describe('contrast', () => {
  it('computes black on white as 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });
  it('gate fills reach 7:1 with white text (the web tokens use the same values)', () => {
    for (const fill of Object.values(gateColors)) {
      expect(contrastRatio('#FFFFFF', fill)).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('theme contrast guard', () => {
  it('all four presets pass', () => {
    expect(themeIds).toHaveLength(4);
    for (const id of themeIds) expect(themeContrastIssues(themes[id])).toEqual([]);
  });
  it('rejects a low-contrast theme', () => {
    const issues = themeContrastIssues({
      primary: '#F5E6A8',
      onPrimary: '#FFFFFF',
      accent: '#F0E0C0',
    });
    expect(issues.map((i) => i.pair)).toContain('onPrimary/primary');
  });
});

describe('palette customisation', () => {
  it('normalises hex and drops junk overrides', () => {
    expect(normalizeHex('abc')).toBe('#AABBCC');
    expect(normalizeHex('#0f5c4d')).toBe('#0F5C4D');
    expect(normalizeHex('red;background:url(x)')).toBeNull();
    expect(sanitizeOverrides({ primary: '#123', bogus: '#000000', ink: 'nope' })).toEqual({
      primary: '#112233',
    });
  });

  it('every preset theme is a valid palette', () => {
    for (const id of themeIds) expect(paletteContrastIssues(resolvePalette(id))).toEqual([]);
  });

  it('overrides win, and unreadable combinations are reported', () => {
    const p = resolvePalette('emerald-gold', { bg: '#101820', surface: '#16222E', ink: '#F5F1E8' });
    expect(p.surface).toBe('#16222E');
    expect(p.primary).toBe('#0F5C4D');
    // dark surface with the default emerald primary and muted grey is not readable
    const issues = paletteContrastIssues(p).map((i) => i.pair);
    expect(issues).toContain('primary/surface');
    expect(issues).toContain('muted/surface');
    const bad = resolvePalette('emerald-gold', { ink: '#EEEEEE' });
    expect(paletteContrastIssues(bad).map((i) => i.pair)).toContain('ink/surface');
  });

  it('mixes tints', () => {
    expect(mixHex('#FFFFFF', '#000000', 0.5)).toBe('#808080');
  });

  it('detects dark colours and picks readable text', () => {
    expect(isDarkHex('#0E1B2E')).toBe(true);
    expect(isDarkHex('#FFFFFF')).toBe(false);
    expect(readableTextOn('#0E1B2E')).toBe('#FFFFFF');
    expect(readableTextOn('#FAF7F2')).toBe('#0A0A07');
  });

  it('all curated colour presets satisfy WCAG contrast rules', () => {
    expect(COLOR_PALETTE_PRESETS.length).toBeGreaterThanOrEqual(8);
    for (const preset of COLOR_PALETTE_PRESETS) {
      const resolved = resolvePalette('emerald-gold', preset.overrides);
      expect(paletteContrastIssues(resolved), preset.id).toEqual([]);
    }
  });

  it('autoFixPaletteContrast repairs unreadable combinations cleanly', () => {
    const brokenCases = [
      { surface: '#FFFFFF', ink: '#FFFFFF', muted: '#EEEEEE', primary: '#F5F5F5' },
      { surface: '#0E1B2E', bg: '#081120', ink: '#141414', muted: '#222222', primary: '#1F3A5F' },
      { surface: '#606060', bg: '#606060', ink: '#707070', accent: '#686868', pattern: '#626262' },
    ];
    for (const bad of brokenCases) {
      const fixed = autoFixPaletteContrast('emerald-gold', bad);
      expect(paletteContrastIssues(resolvePalette('emerald-gold', fixed))).toEqual([]);
    }
  });

  it('generatePaletteFromColor produces WCAG-passing light and dark palettes from any seed', () => {
    const seeds = [
      '#000000',
      '#FFFFFF',
      '#FFFF00',
      '#00FF00',
      '#FF00FF',
      '#F9A8D4',
      '#0F5C4D',
      '#7A1F3D',
      '#808080',
      '#1D4ED8',
    ];
    for (const seed of seeds) {
      const light = resolvePalette('emerald-gold', generatePaletteFromColor(seed, 'light'));
      const dark = resolvePalette('emerald-gold', generatePaletteFromColor(seed, 'dark'));
      expect(isDarkHex(light.surface), `${seed} light surface`).toBe(false);
      expect(isDarkHex(dark.surface), `${seed} dark surface`).toBe(true);
      expect(paletteContrastIssues(light), `${seed} light`).toEqual([]);
      expect(paletteContrastIssues(dark), `${seed} dark`).toEqual([]);
    }
  });

  it('builds linear gradients and ships curated gradient presets', () => {
    expect(buildLinearGradient('#112233', '#445566', 160)).toBe(
      'linear-gradient(160deg, #112233 0%, #445566 100%)',
    );
    expect(CARD_GRADIENT_PRESETS.length).toBeGreaterThanOrEqual(8);
  });
});
