import { describe, expect, it } from 'vitest';
import { resolvePalette } from '@harusi/ui-tokens/palette';
import { ornateStudioPreset, type OrnatePresetId } from './ornate-presets';

const PRESETS: OrnatePresetId[] = [
  'familyInvite',
  'floralCorner',
  'wildflowerArch',
  'mandalaArch',
  'marigoldGarland',
];

function decodeSvgDataUri(uri: string | undefined): string {
  expect(uri).toMatch(/^data:image\/svg\+xml;base64,/);
  const b64 = uri!.replace(/^data:image\/svg\+xml;base64,/, '');
  return Buffer.from(b64, 'base64').toString('utf8');
}

describe('ornateStudioPreset', () => {
  it('applies custom palette colours to both elements and SVG background', () => {
    const palette = resolvePalette('emerald-gold', {
      primary: '#7A1F3D',
      accent: '#1F3A5F',
      pattern: '#9D174D',
      surface: '#FFF5F7',
      bg: '#FCEEF2',
      ink: '#26141B',
      muted: '#694D56',
    });

    for (const id of PRESETS) {
      const design = ornateStudioPreset(id, palette);
      expect(design.textColor).toBe('#26141B');
      expect(design.accentColor).toBe('#1F3A5F');
      const svg = decodeSvgDataUri(design.background?.imageUrl);
      expect(svg).toContain('#7A1F3D');
      expect(design.elements?.some((el) => el.color === '#7A1F3D' || el.color === '#26141B')).toBe(
        true,
      );
    }
  });

  it('honours separate template colours (names, ornament, ornamentAccent, frame)', () => {
    const palette = resolvePalette('emerald-gold');
    const design = ornateStudioPreset('floralCorner', palette, {
      names: '#881337',
      ornament: '#1D4ED8',
      ornamentAccent: '#D97706',
      frame: '#4338CA',
    });
    expect(design.accentColor).toBe('#D97706');
    expect(design.elements?.find((el) => el.type === 'names')?.color).toBe('#881337');
    const svg = decodeSvgDataUri(design.background?.imageUrl);
    expect(svg).toContain('#1D4ED8');
  });

  it('baroque presets: dark velvet from the palette, light gold lettering, QR at the foot', () => {
    const palette = resolvePalette('emerald-gold', { primary: '#7A1F3D', accent: '#1F3A5F' });
    for (const id of ['baroqueCross', 'baroqueMonogram'] as const) {
      const design = ornateStudioPreset(id, palette, { names: '#881337' });
      const svg = decodeSvgDataUri(design.background?.imageUrl);
      expect(svg).toContain('#1F3A5F'); // gold gradient follows the accent
      expect(svg).toContain('bq-velvet');
      expect(design.accentColor).toBe('#1F3A5F');
      expect(design.textColor).not.toBe(palette.ink); // light lettering on the dark velvet
      expect(design.elements?.find((el) => el.type === 'names')?.color).toBe('#881337');
      const qr = design.elements?.find((el) => el.type === 'qr');
      expect(qr?.y).toBeGreaterThan(70);
    }
    expect(decodeSvgDataUri(ornateStudioPreset('baroqueCross').background?.imageUrl)).toContain(
      'bq-cross',
    );
  });
});
