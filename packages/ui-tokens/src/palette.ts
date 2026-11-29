import { contrastRatio, luminance, MIN_NON_TEXT_CONTRAST, MIN_TEXT_CONTRAST } from './contrast';
import { lightColors } from './colors';
import { resolveTheme, type ContrastIssue } from './themes';

/**
 * Full colour customisation of a wedding's digital card and print card. A preset theme supplies
 * the base; an event may override any of these keys. Never customisable: the QR block (always
 * black on white, §6.4) and the status colours (success/warning/danger/info).
 */
export const PALETTE_KEYS = [
  'primary',
  'onPrimary',
  'accent',
  'bg',
  'surface',
  'ink',
  'muted',
  'border',
  'pattern',
] as const;
export type PaletteKey = (typeof PALETTE_KEYS)[number];
export type Palette = Record<PaletteKey, string>;
export type PaletteOverrides = Partial<Palette>;

/** The border ornament is decoration with no meaning; it only has to be visible. */
const MIN_DECORATION_CONTRAST = 1.5;

const HEX6 = /^#[0-9a-f]{6}$/i;

/** `#abc`, `abc`, `#AABBCC` → `#AABBCC`; anything else → null. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let v = value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(v)) v = v.replace(/./g, (c) => c + c);
  const out = `#${v}`;
  return HEX6.test(out) ? out.toUpperCase() : null;
}

/** Keeps only known keys with valid colours (untrusted input from storage or the API). */
export function sanitizeOverrides(raw: unknown): PaletteOverrides {
  const out: PaletteOverrides = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of PALETTE_KEYS) {
    const hex = normalizeHex((raw as Record<string, unknown>)[k]);
    if (hex) out[k] = hex;
  }
  return out;
}

/** The theme's own colours, with the neutral tokens from §17.2 for everything it does not set. */
export function themePalette(themeId: string | null | undefined): Palette {
  const t = resolveTheme(themeId);
  return {
    primary: t.primary,
    onPrimary: t.onPrimary,
    accent: t.accent,
    pattern: t.pattern,
    bg: lightColors.bg,
    surface: lightColors.surface,
    ink: lightColors.ink,
    muted: lightColors.muted,
    border: lightColors.border,
  };
}

export function resolvePalette(
  themeId: string | null | undefined,
  overrides?: PaletteOverrides | null,
): Palette {
  return { ...themePalette(themeId), ...sanitizeOverrides(overrides) };
}

/**
 * Contrast failures for a palette; empty means it may be saved. Text pairs need 4.5:1; the accent
 * and the success tick (trust strip) are decorative or icons and need 3:1 (ADR 006).
 */
export function paletteContrastIssues(p: Palette): ContrastIssue[] {
  const checks: [string, string, string, number][] = [
    ['onPrimary/primary', p.onPrimary, p.primary, MIN_TEXT_CONTRAST],
    ['primary/surface', p.primary, p.surface, MIN_TEXT_CONTRAST],
    ['primary/bg', p.primary, p.bg, MIN_TEXT_CONTRAST],
    ['ink/surface', p.ink, p.surface, MIN_TEXT_CONTRAST],
    ['ink/bg', p.ink, p.bg, MIN_TEXT_CONTRAST],
    ['muted/surface', p.muted, p.surface, MIN_TEXT_CONTRAST],
    ['muted/bg', p.muted, p.bg, MIN_TEXT_CONTRAST],
    ['accent/surface', p.accent, p.surface, MIN_NON_TEXT_CONTRAST],
    ['pattern/surface', p.pattern, p.surface, MIN_DECORATION_CONTRAST],
    ['success/surface', lightColors.success, p.surface, MIN_NON_TEXT_CONTRAST],
  ];
  return checks
    .map(([pair, fg, bg, min]) => ({ pair, ratio: contrastRatio(fg, bg), min }))
    .filter((c) => c.ratio < c.min)
    .map(({ pair, ratio }) => ({ pair, ratio }));
}

/** `base` mixed with `over` at `amount` (0–1): used for soft banner tints on any surface colour. */
export function mixHex(base: string, over: string, amount: number): string {
  const a = parseInt(base.slice(1), 16);
  const b = parseInt(over.slice(1), 16);
  const ch = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - amount) + ((b >> shift) & 255) * amount);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`.toUpperCase();
}

export function isDarkHex(hex: string): boolean {
  return luminance(hex) < 0.25;
}

export function readableTextOn(bgHex: string, light = '#FFFFFF', dark = '#0A0A07'): string {
  return contrastRatio(light, bgHex) >= contrastRatio(dark, bgHex) ? light : dark;
}

export interface ColorPalettePreset {
  id: string;
  nameEn: string;
  nameSw: string;
  overrides: PaletteOverrides;
}

export const COLOR_PALETTE_PRESETS: readonly ColorPalettePreset[] = [
  {
    id: 'emerald-gold',
    nameEn: 'Emerald & Gold',
    nameSw: 'Zumaridi na Dhahabu',
    overrides: {
      primary: '#0F5C4D',
      onPrimary: '#FFFFFF',
      accent: '#B8893B',
      pattern: '#B8893B',
      bg: '#FBF8F3',
      surface: '#FFFFFF',
      ink: '#0A0A07',
      muted: '#5F6368',
      border: '#E6DFD3',
    },
  },
  {
    id: 'burgundy-gold',
    nameEn: 'Burgundy & Gold',
    nameSw: 'Zambarau ya Divai na Dhahabu',
    overrides: {
      primary: '#7A1F3D',
      onPrimary: '#FFFFFF',
      accent: '#B8893B',
      pattern: '#C28F52',
      bg: '#FDF7F5',
      surface: '#FFFFFF',
      ink: '#26141B',
      muted: '#694D56',
      border: '#EAD8DC',
    },
  },
  {
    id: 'royal-plum',
    nameEn: 'Royal Plum',
    nameSw: 'Zambarau ya Kifalme',
    overrides: {
      primary: '#581C87',
      onPrimary: '#FFFFFF',
      accent: '#B47B1E',
      pattern: '#9B72CF',
      bg: '#FAF6FD',
      surface: '#FFFFFF',
      ink: '#1E112A',
      muted: '#5E4B70',
      border: '#E5D8F2',
    },
  },
  {
    id: 'blush-rose',
    nameEn: 'Blush Rose',
    nameSw: 'Waridi Nyepesi',
    overrides: {
      primary: '#9D174D',
      onPrimary: '#FFFFFF',
      accent: '#BE185D',
      pattern: '#D977A3',
      bg: '#FFF1F5',
      surface: '#FFF9FB',
      ink: '#340F20',
      muted: '#734458',
      border: '#F3CEDB',
    },
  },
  {
    id: 'coastal-teal',
    nameEn: 'Coastal Teal',
    nameSw: 'Bluu ya Bahari',
    overrides: {
      primary: '#0F5C66',
      onPrimary: '#FFFFFF',
      accent: '#B45309',
      pattern: '#2E8B96',
      bg: '#F2FAFA',
      surface: '#FFFFFF',
      ink: '#102A2E',
      muted: '#4A686D',
      border: '#CFE3E5',
    },
  },
  {
    id: 'sage-bronze',
    nameEn: 'Sage & Bronze',
    nameSw: 'Majani na Shaba',
    overrides: {
      primary: '#2D5A3D',
      onPrimary: '#FFFFFF',
      accent: '#8C6239',
      pattern: '#6D9377',
      bg: '#F4F8F4',
      surface: '#FFFFFF',
      ink: '#182A1E',
      muted: '#4D6555',
      border: '#D5E3D7',
    },
  },
  {
    id: 'midnight-gold',
    nameEn: 'Midnight Gold',
    nameSw: 'Usiku na Dhahabu',
    overrides: {
      primary: '#E5C158',
      onPrimary: '#0E1B2E',
      accent: '#D4AF37',
      pattern: '#A68938',
      bg: '#081120',
      surface: '#0E1B2E',
      ink: '#FAF7F0',
      muted: '#B8C5D6',
      border: '#253752',
    },
  },
  {
    id: 'obsidian-gold',
    nameEn: 'Obsidian Gold',
    nameSw: 'Nyeusi na Dhahabu',
    overrides: {
      primary: '#E5C158',
      onPrimary: '#121210',
      accent: '#C9A23F',
      pattern: '#9A7D32',
      bg: '#090908',
      surface: '#121210',
      ink: '#FAF8F2',
      muted: '#BEB8AA',
      border: '#2F2C24',
    },
  },
];

function adjustToward(
  hex: string,
  target: string,
  minRatio: number,
  againstList: string[],
): string {
  if (againstList.every((bg) => contrastRatio(hex, bg) >= minRatio)) return hex;
  for (let i = 1; i <= 20; i++) {
    const candidate = mixHex(hex, target, i * 0.05);
    if (againstList.every((bg) => contrastRatio(candidate, bg) >= minRatio)) return candidate;
  }
  return target;
}

/**
 * Adjusts failing colours in `overrides` just enough to satisfy WCAG contrast rules while
 * preserving the user's chosen aesthetic (light or dark surface).
 */
export function autoFixPaletteContrast(
  themeId: string | null | undefined,
  overrides: PaletteOverrides,
): PaletteOverrides {
  const clean = sanitizeOverrides(overrides);
  const p = resolvePalette(themeId, clean);
  if (paletteContrastIssues(p).length === 0) return clean;

  if (contrastRatio(lightColors.success, p.surface) < MIN_NON_TEXT_CONTRAST) {
    const surfaceTarget = isDarkHex(p.surface) ? '#0A0A07' : '#FFFFFF';
    p.surface = adjustToward(p.surface, surfaceTarget, 3.05, [lightColors.success]);
  }
  if (isDarkHex(p.surface) !== isDarkHex(p.bg)) {
    p.bg = mixHex(p.surface, isDarkHex(p.surface) ? '#000000' : '#FFFFFF', 0.15);
  }

  const fgTarget = isDarkHex(p.surface) ? '#FAF8F2' : '#141411';
  p.ink = adjustToward(p.ink, fgTarget, 4.6, [p.surface, p.bg]);
  p.muted = adjustToward(p.muted, fgTarget, 4.6, [p.surface, p.bg]);
  p.primary = adjustToward(p.primary, fgTarget, 4.6, [p.surface, p.bg]);
  if (contrastRatio(p.onPrimary, p.primary) < MIN_TEXT_CONTRAST) {
    p.onPrimary = readableTextOn(p.primary);
  }
  p.accent = adjustToward(p.accent, fgTarget, 3.1, [p.surface]);
  p.pattern = adjustToward(p.pattern, fgTarget, 1.6, [p.surface]);

  const base = themePalette(themeId);
  const out: PaletteOverrides = {};
  for (const k of PALETTE_KEYS) {
    if (p[k] !== base[k]) out[k] = p[k];
  }
  return out;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = normalizeHex(hex) ?? '#0F5C4D';
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h * 60, s, l };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, s));
  const lig = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  const ch = (v: number) =>
    Math.round(Math.max(0, Math.min(255, (v + m) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${ch(r1)}${ch(g1)}${ch(b1)}`.toUpperCase();
}

/**
 * Generates a full, WCAG-compliant 9-colour card palette from a single seed colour in either light
 * or dark mode. Neutral seeds pair automatically with warm metallic gold accents.
 */
export function generatePaletteFromColor(
  seedHex: string,
  mode: 'light' | 'dark' = 'light',
): PaletteOverrides {
  const seed = normalizeHex(seedHex) ?? '#0F5C4D';
  const { h, s, l } = hexToHsl(seed);
  const neutral = s < 0.08;

  let raw: PaletteOverrides;
  if (mode === 'dark') {
    const primary = hslToHex(
      neutral ? 42 : h,
      neutral ? 0.65 : Math.min(Math.max(s, 0.45), 0.78),
      0.74,
    );
    raw = {
      surface: hslToHex(h, Math.min(s * 0.48, 0.45), 0.09),
      bg: hslToHex(h, Math.min(s * 0.5, 0.45), 0.05),
      primary,
      onPrimary: readableTextOn(primary),
      accent: hslToHex(neutral ? 42 : (h + 36) % 360, 0.62, 0.66),
      pattern: hslToHex(neutral ? 42 : (h + 20) % 360, 0.46, 0.48),
      ink: '#FAF8F3',
      muted: hslToHex(h, Math.min(s * 0.18, 0.16), 0.74),
      border: hslToHex(h, Math.min(s * 0.28, 0.28), 0.24),
    };
  } else {
    const primary = hslToHex(
      h,
      Math.max(s, neutral ? 0.04 : 0.35),
      Math.min(Math.max(l, 0.18), 0.36),
    );
    raw = {
      surface: '#FFFFFF',
      bg: hslToHex(h, Math.min(s * 0.28, 0.24), 0.97),
      primary,
      onPrimary: readableTextOn(primary),
      accent: hslToHex(
        neutral ? 38 : (h + 38) % 360,
        neutral ? 0.55 : Math.min(Math.max(s, 0.4), 0.72),
        0.4,
      ),
      pattern: hslToHex(
        neutral ? 38 : (h + 22) % 360,
        neutral ? 0.45 : Math.min(Math.max(s, 0.3), 0.6),
        0.5,
      ),
      ink: hslToHex(h, Math.min(s * 0.3, 0.24), 0.11),
      muted: hslToHex(h, Math.min(s * 0.18, 0.16), 0.36),
      border: hslToHex(h, Math.min(s * 0.24, 0.22), 0.86),
    };
  }

  const fixed = autoFixPaletteContrast('emerald-gold', raw);
  const full = resolvePalette('emerald-gold', fixed);
  const out: PaletteOverrides = {};
  for (const k of PALETTE_KEYS) out[k] = full[k];
  return out;
}

export interface CardGradientPreset {
  id: string;
  nameEn: string;
  nameSw: string;
  from: string;
  to: string;
  angle: number;
  value: string;
}

export function buildLinearGradient(from: string, to: string, angle = 135): string {
  const f = normalizeHex(from) ?? '#FAF7F2';
  const t = normalizeHex(to) ?? '#EFE4D2';
  const a = Math.max(0, Math.min(360, Math.round(angle)));
  return `linear-gradient(${a}deg, ${f} 0%, ${t} 100%)`;
}

export const CARD_GRADIENT_PRESETS: readonly CardGradientPreset[] = [
  {
    id: 'ivory-champagne',
    nameEn: 'Ivory Champagne',
    nameSw: 'Krimu ya Shampeni',
    from: '#FFFDF9',
    to: '#F3E7D3',
    angle: 160,
    value: 'linear-gradient(160deg, #FFFDF9 0%, #F3E7D3 100%)',
  },
  {
    id: 'blush-silk',
    nameEn: 'Blush Silk',
    nameSw: 'Hariri ya Waridi',
    from: '#FFF6F8',
    to: '#F8DDE5',
    angle: 145,
    value: 'linear-gradient(145deg, #FFF6F8 0%, #F8DDE5 100%)',
  },
  {
    id: 'sage-mist',
    nameEn: 'Sage Mist',
    nameSw: 'Ukungu wa Majani',
    from: '#F6FAF6',
    to: '#DFECE1',
    angle: 150,
    value: 'linear-gradient(150deg, #F6FAF6 0%, #DFECE1 100%)',
  },
  {
    id: 'coastal-pearl',
    nameEn: 'Coastal Pearl',
    nameSw: 'Lulu ya Pwani',
    from: '#F5FBFB',
    to: '#DCEEEF',
    angle: 150,
    value: 'linear-gradient(150deg, #F5FBFB 0%, #DCEEEF 100%)',
  },
  {
    id: 'emerald-forest',
    nameEn: 'Emerald Forest',
    nameSw: 'Msitu wa Zumaridi',
    from: '#0B2E1A',
    to: '#195E38',
    angle: 135,
    value: 'linear-gradient(135deg, #0B2E1A 0%, #195E38 100%)',
  },
  {
    id: 'midnight-navy',
    nameEn: 'Midnight Navy',
    nameSw: 'Usiku wa Bahari',
    from: '#091224',
    to: '#1A2D4F',
    angle: 135,
    value: 'linear-gradient(135deg, #091224 0%, #1A2D4F 100%)',
  },
  {
    id: 'royal-burgundy',
    nameEn: 'Royal Burgundy',
    nameSw: 'Divai ya Kifalme',
    from: '#3E0E20',
    to: '#7A1F3D',
    angle: 135,
    value: 'linear-gradient(135deg, #3E0E20 0%, #7A1F3D 100%)',
  },
  {
    id: 'obsidian-amber',
    nameEn: 'Obsidian Silk',
    nameSw: 'Nyeusi ya Kifahari',
    from: '#121210',
    to: '#2A251B',
    angle: 145,
    value: 'linear-gradient(145deg, #121210 0%, #2A251B 100%)',
  },
];
