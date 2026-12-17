import type { CardTemplateColors, CustomCardDesign } from '@harusi/schemas';
import { defaultCustomElements } from '@harusi/schemas';
import { mixHex, type Palette } from '@harusi/ui-tokens/palette';

import { familyArtSvg, familyTones } from './family-art';
import { baroqueArtSvg, baroqueTones, svgDataUri } from './baroque-art';

export type OrnatePresetId =
  | 'familyInvite'
  | 'floralCorner'
  | 'wildflowerArch'
  | 'mandalaArch'
  | 'marigoldGarland'
  | 'baroqueCross'
  | 'baroqueMonogram';

export const ORNATE_PRESET_IDS: readonly OrnatePresetId[] = [
  'familyInvite',
  'floralCorner',
  'wildflowerArch',
  'mandalaArch',
  'marigoldGarland',
  'baroqueCross',
  'baroqueMonogram',
];

/** Velvet & gold: light-gold lettering on a dark card, QR at the bottom where the seal was. */
function baroquePreset(
  crest: 'cross' | 'monogram',
  palette: Palette | undefined,
  colors: CardTemplateColors | undefined,
): CustomCardDesign {
  const p: Palette = palette ?? {
    primary: '#0F5C4D',
    onPrimary: '#FFFFFF',
    accent: '#B8893B',
    pattern: '#B8893B',
    bg: '#FBF8F3',
    surface: '#FFFFFF',
    ink: '#0A0A07',
    muted: '#5F6368',
    border: '#E6DFD3',
  };
  const t = baroqueTones(p, colors);
  return {
    background: { type: 'image', imageUrl: svgDataUri(baroqueArtSvg(t, crest)) },
    frame: { show: false, style: 'none' },
    textColor: t.text,
    accentColor: t.gold,
    elements: defaultCustomElements().map((el) => {
      if (el.type === 'eyebrow')
        return {
          ...el,
          fontFamily: 'dmsans',
          fontSize: 12,
          letterSpacing: 4,
          y: 20,
          color: t.text,
        };
      if (el.type === 'guest')
        return {
          ...el,
          fontFamily: 'dmsans',
          textTransform: 'uppercase',
          letterSpacing: 2,
          y: 25,
          color: t.text,
        };
      if (el.type === 'divider') return { ...el, y: 30, color: t.gold };
      if (el.type === 'title')
        return {
          ...el,
          fontFamily: 'dmsans',
          fontStyle: 'normal',
          fontSize: 15,
          y: 34,
          color: t.text,
        };
      if (el.type === 'names')
        return {
          ...el,
          fontFamily: 'script',
          fontSize: 52,
          fontWeight: 'normal',
          y: 40,
          color: t.names,
        };
      if (el.type === 'date')
        return { ...el, fontFamily: 'dmsans', fontSize: 15, y: 50, color: t.text };
      if (el.type === 'venue')
        return { ...el, fontFamily: 'dmsans', fontWeight: 'bold', y: 55, color: t.text };
      if (el.type === 'message') return { ...el, y: 61, color: t.text };
      if (el.type === 'dress') return { ...el, y: 67, color: t.text };
      if (el.type === 'qr') return { ...el, y: 76, width: 17 };
      if (el.type === 'sender') return { ...el, y: 95, color: t.text };
      return { ...el, color: t.text };
    }),
  };
}

function toSvgDataUri(svg: string): string {
  // Works in both browser (btoa) and Node (Buffer) without escaping issues in CSS url(...)
  const encoded =
    typeof Buffer !== 'undefined'
      ? Buffer.from(svg, 'utf8').toString('base64')
      : btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${encoded}`;
}

function floralCornerSvg(p?: Palette): string {
  const bg = p?.surface ?? '#FAF7F0';
  const foliage = p ? mixHex(p.muted, p.primary, 0.35) : '#7A6D5D';
  const mauve = p ? mixHex(p.primary, p.muted, 0.45) : '#8C747E';
  const mauveLight = p ? mixHex(mauve, bg, 0.28) : '#A08992';
  const crimson = p?.primary ?? '#A43242';
  const crimsonLight = p ? mixHex(crimson, '#FFFFFF', 0.22) : '#C2515E';
  const olive = p ? mixHex(p.primary, p.accent, 0.5) : '#7B7D5E';
  const dahlia = p ? mixHex(p.accent, '#FFFFFF', 0.16) : '#E8BC5E';
  const dahliaInner = p ? mixHex(p.accent, '#FFFFFF', 0.32) : '#F4D27E';
  const dahliaCore = p ? mixHex(p.accent, '#000000', 0.22) : '#BD8228';
  const peach = p ? mixHex(p.accent, bg, 0.48) : '#F3CBB4';
  const peachCore = p ? mixHex(p.accent, p.primary, 0.35) : '#D48D72';
  const rosePaper = p ? mixHex(bg, p.accent, 0.08) : '#F8F1EA';
  const roseStroke = p ? mixHex(bg, p.border, 0.6) : '#E4D2C4';
  const terra = p ? mixHex(p.primary, p.accent, 0.45) : '#CE8E74';

  const bouquet = `<path d="M 190 12 Q 245 35 285 8" stroke="${foliage}" stroke-width="1.6" fill="none"/>
    <path d="M 165 40 Q 210 68 232 108 Q 190 88 165 40 Z" fill="${mauve}" opacity="0.88"/>
    <path d="M 188 28 Q 240 48 265 82 Q 218 70 188 28 Z" fill="${mauveLight}" opacity="0.82"/>
    <path d="M 55 185 Q 85 215 88 258 Q 52 232 55 185 Z" fill="${crimson}"/>
    <path d="M 35 198 Q 58 242 46 286 Q 20 250 35 198 Z" fill="${crimsonLight}" opacity="0.9"/>
    <path d="M 92 145 Q 130 155 152 178 Q 112 174 92 145 Z" fill="${olive}"/>
    <circle cx="52" cy="34" r="34" fill="${dahlia}"/>
    <circle cx="52" cy="34" r="20" fill="${dahliaInner}"/>
    <circle cx="52" cy="34" r="10" fill="${dahliaCore}"/>
    <circle cx="175" cy="22" r="26" fill="${peach}"/>
    <circle cx="175" cy="22" r="10" fill="${peachCore}"/>
    <circle cx="116" cy="70" r="30" fill="${rosePaper}" stroke="${roseStroke}"/>
    <circle cx="50" cy="100" r="28" fill="${terra}"/>
    <circle cx="94" cy="118" r="18" fill="${crimson}"/>
    <circle cx="32" cy="162" r="30" fill="${peach}" stroke="${roseStroke}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="940" viewBox="0 0 640 940">
  <rect width="640" height="940" fill="${bg}"/>
  <g transform="translate(-8,-8)">${bouquet}</g>
  <g transform="translate(648,948) rotate(180)">${bouquet}</g>
</svg>`;
}

function wildflowerArchSvg(p?: Palette): string {
  const bg = p?.surface ?? '#F9F7F2';
  const arch = p?.accent ?? '#B29456';
  const vine = p?.primary ?? '#4E6F44';
  const bloomFill = p ? mixHex(p.primary, '#FFFFFF', 0.35) : '#9CB7DC';
  const bloomStroke = p?.primary ?? '#7A99C4';
  const daisyFill = p ? mixHex(p.surface, p.border, 0.2) : '#F3EFE6';
  const daisyStroke = p?.border ?? '#D6CFC2';
  const cosmosFill = p ? mixHex(p.pattern, '#FFFFFF', 0.25) : '#E8A9B2';
  const cosmosStroke = p?.pattern ?? '#CF8692';
  const buttercup = p ? mixHex(p.accent, '#FFFFFF', 0.2) : '#E8AC3C';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="940" viewBox="0 0 640 940">
  <rect width="640" height="940" fill="${bg}"/>
  <g stroke="${arch}" stroke-width="1.8" fill="none">
    <path d="M 92 795 L 92 318 A 228 228 0 0 1 548 318 L 548 795 Z"/>
    <path d="M 120 767 L 120 318 A 200 200 0 0 1 520 318 L 520 767 Z"/>
  </g>
  <g stroke="${vine}" stroke-width="1.8" fill="none">
    <path d="M 90 780 Q 65 650 86 500 Q 105 360 88 230 Q 130 130 220 96"/>
    <path d="M 552 770 Q 575 630 554 480 Q 535 340 546 210 Q 510 120 430 98"/>
  </g>
  <circle cx="78" cy="340" r="22" fill="${bloomFill}" stroke="${bloomStroke}"/>
  <circle cx="562" cy="405" r="24" fill="${bloomFill}" stroke="${bloomStroke}"/>
  <circle cx="536" cy="605" r="22" fill="${bloomFill}" stroke="${bloomStroke}"/>
  <circle cx="500" cy="168" r="20" fill="${daisyFill}" stroke="${daisyStroke}"/>
  <circle cx="64" cy="740" r="18" fill="${cosmosFill}" stroke="${cosmosStroke}"/>
  <circle cx="432" cy="766" r="12" fill="${buttercup}"/>
</svg>`;
}

function mandalaArchSvg(p?: Palette): string {
  const outerBg = p?.bg ?? '#FCF9EE';
  const archPaper = p?.surface ?? '#FFFFFF';
  const mandala = p?.pattern ?? '#B89B5E';
  const outerStroke = p?.primary ?? '#A48642';
  const innerStroke = p?.accent ?? '#C7AD6A';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="940" viewBox="0 0 640 940">
  <rect width="640" height="940" fill="${outerBg}"/>
  <g stroke="${mandala}" fill="none" opacity="0.65">
    <circle cx="320" cy="40" r="185" stroke-width="1.2"/>
    <circle cx="320" cy="40" r="158" stroke-width="1" stroke-dasharray="4 4"/>
    <circle cx="320" cy="40" r="130" stroke-width="1.4"/>
    <circle cx="60" cy="20" r="120" stroke-width="1"/>
    <circle cx="580" cy="20" r="120" stroke-width="1"/>
  </g>
  <path d="M 56 940 L 56 268 Q 56 218 112 214 L 166 210 Q 190 156 246 142 Q 290 130 320 92 Q 350 130 394 142 Q 450 156 474 210 L 528 214 Q 584 218 584 268 L 584 940 Z" fill="${archPaper}" stroke="${outerStroke}" stroke-width="3"/>
  <path d="M 76 940 L 76 276 Q 76 236 126 232 L 178 228 Q 200 176 252 162 Q 294 150 320 116 Q 346 150 388 162 Q 440 176 462 228 L 514 232 Q 564 236 564 276 L 564 940" fill="none" stroke="${innerStroke}" stroke-width="1.5"/>
</svg>`;
}

function marigoldGarlandSvg(p?: Palette): string {
  const bg = p?.surface ?? '#FBF8F0';
  const leaf = p?.primary ?? '#3B7A28';
  const arch = p?.pattern ?? '#9E7B30';
  const bloomA = p?.accent ?? '#EB6D14';
  const bloomB = p ? mixHex(p.accent, '#FFFFFF', 0.22) : '#F6931E';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="940" viewBox="0 0 640 940">
  <rect width="640" height="940" fill="${bg}"/>
  <path d="M 0 0 L 270 0 Q 210 55 150 40 Q 95 130 35 160 L 0 210 Z" fill="${leaf}"/>
  <path d="M 640 0 L 370 0 Q 430 55 490 40 Q 545 130 605 160 L 640 210 Z" fill="${leaf}"/>
  <path d="M 0 940 L 0 650 Q 50 720 65 820 L 140 940 Z" fill="${leaf}"/>
  <path d="M 640 940 L 640 650 Q 590 720 575 820 L 500 940 Z" fill="${leaf}"/>
  <path d="M 100 735 L 100 260 Q 100 222 140 212 Q 146 168 198 156 Q 216 116 266 106 Q 294 64 320 42 Q 346 64 374 106 Q 424 116 442 156 Q 494 168 500 212 Q 540 222 540 260 L 540 735" fill="none" stroke="${arch}" stroke-width="2.5"/>
  <path d="M 108 735 L 108 264 Q 108 230 146 220 Q 152 178 204 166 Q 222 126 270 116 Q 296 76 320 56 Q 344 76 370 116 Q 418 126 436 166 Q 488 178 494 220 Q 532 230 532 264 L 532 735" fill="none" stroke="${arch}" stroke-width="1.2"/>
  <circle cx="52" cy="110" r="14" fill="${bloomA}"/>
  <circle cx="52" cy="180" r="14" fill="${bloomB}"/>
  <circle cx="52" cy="250" r="14" fill="${bloomA}"/>
  <circle cx="52" cy="320" r="14" fill="${bloomB}"/>
  <circle cx="52" cy="390" r="14" fill="${bloomA}"/>
  <circle cx="588" cy="110" r="14" fill="${bloomA}"/>
  <circle cx="588" cy="180" r="14" fill="${bloomB}"/>
  <circle cx="588" cy="250" r="14" fill="${bloomA}"/>
  <circle cx="588" cy="320" r="14" fill="${bloomB}"/>
  <circle cx="588" cy="390" r="14" fill="${bloomA}"/>
</svg>`;
}

export function ornateStudioPreset(
  preset: OrnatePresetId,
  palette?: Palette,
  colors?: CardTemplateColors,
): CustomCardDesign {
  const effectivePalette: Palette | undefined = palette
    ? {
        ...palette,
        primary: colors?.ornament || palette.primary,
        accent: colors?.ornamentAccent || palette.accent,
        pattern: colors?.frame || palette.pattern,
      }
    : undefined;
  if (preset === 'baroqueCross') return baroquePreset('cross', palette, colors);
  if (preset === 'baroqueMonogram') return baroquePreset('monogram', palette, colors);
  const baseElements = defaultCustomElements();
  if (preset === 'familyInvite') {
    const t = familyTones(
      palette ?? {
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
      colors,
    );
    return {
      background: { type: 'image', imageUrl: svgDataUri(familyArtSvg(t)) },
      frame: { show: false, style: 'none' },
      textColor: t.ink,
      accentColor: t.gold,
      elements: baseElements.map((el) => {
        if (el.type === 'sender') return { ...el, y: 15, color: t.ink };
        if (el.type === 'title')
          return {
            ...el,
            fontFamily: 'dmsans',
            fontStyle: 'normal',
            fontSize: 14,
            y: 22,
            color: t.muted,
          };
        if (el.type === 'guest')
          return {
            ...el,
            fontFamily: 'dmsans',
            fontWeight: 'bold',
            fontSize: 24,
            y: 28,
            color: t.ink,
          };
        if (el.type === 'divider') return { ...el, y: 33, color: t.gold };
        if (el.type === 'eyebrow')
          return { ...el, fontFamily: 'dmsans', fontSize: 13, y: 36, color: t.muted };
        if (el.type === 'names')
          return {
            ...el,
            fontFamily: 'playfair',
            fontWeight: 'bold',
            fontSize: 42,
            y: 41,
            color: t.names,
          };
        if (el.type === 'date') return { ...el, fontSize: 18, y: 50, color: t.ink };
        if (el.type === 'venue') return { ...el, y: 56, color: t.ink };
        if (el.type === 'message') return { ...el, y: 62, color: t.muted };
        if (el.type === 'dress') return { ...el, y: 69, color: t.ink };
        if (el.type === 'qr') return { ...el, y: 75 };
        return { ...el, color: t.ink };
      }),
    };
  }
  if (preset === 'floralCorner') {
    const ink = palette?.ink ?? '#3D3734';
    const muted = palette?.muted ?? '#6B625D';
    const primary = colors?.names ?? palette?.primary ?? '#2B2624';
    const accent = colors?.ornamentAccent ?? palette?.accent ?? '#A43242';
    return {
      background: { type: 'image', imageUrl: toSvgDataUri(floralCornerSvg(effectivePalette)) },
      frame: { show: false, style: 'none' },
      textColor: ink,
      accentColor: accent,
      elements: baseElements.map((el) => {
        if (el.type === 'names')
          return { ...el, fontFamily: 'script', fontSize: 54, y: 34, color: primary };
        if (el.type === 'eyebrow')
          return { ...el, fontFamily: 'dmsans', y: 16, color: palette ? accent : ink };
        if (el.type === 'title')
          return {
            ...el,
            fontFamily: 'playfair',
            fontStyle: 'normal',
            fontSize: 22,
            y: 22,
            color: ink,
          };
        if (el.type === 'guest') return { ...el, y: 29, color: muted };
        if (el.type === 'date') return { ...el, y: 47, color: ink };
        if (el.type === 'venue') return { ...el, y: 53, color: ink };
        if (el.type === 'message') return { ...el, y: 60, color: muted };
        if (el.type === 'qr') return { ...el, y: 71 };
        return { ...el, color: ink };
      }),
    };
  }
  if (preset === 'wildflowerArch') {
    const ink = palette?.ink ?? '#33312E';
    const muted = palette?.muted ?? '#5E5A52';
    const primary = colors?.names ?? palette?.primary ?? '#7E6D41';
    const accent = colors?.ornamentAccent ?? palette?.accent ?? '#7E6D41';
    return {
      background: { type: 'image', imageUrl: toSvgDataUri(wildflowerArchSvg(effectivePalette)) },
      frame: { show: false, style: 'none' },
      textColor: ink,
      accentColor: accent,
      elements: baseElements.map((el) => {
        if (el.type === 'eyebrow')
          return { ...el, fontFamily: 'dmsans', fontSize: 11, y: 19, color: ink };
        if (el.type === 'guest')
          return { ...el, fontFamily: 'playfair', fontStyle: 'italic', y: 24, color: muted };
        if (el.type === 'names')
          return {
            ...el,
            fontFamily: 'playfair',
            fontSize: 32,
            y: 30,
            textTransform: 'uppercase',
            color: primary,
          };
        if (el.type === 'title')
          return {
            ...el,
            fontFamily: 'dmsans',
            fontStyle: 'normal',
            fontSize: 12,
            y: 40,
            color: ink,
          };
        if (el.type === 'date')
          return { ...el, fontFamily: 'playfair', fontSize: 18, y: 47, color: ink };
        if (el.type === 'venue')
          return { ...el, fontFamily: 'dmsans', fontSize: 11, y: 54, color: ink };
        if (el.type === 'qr') return { ...el, y: 65 };
        if (el.type === 'sender')
          return { ...el, y: 88, fontFamily: 'playfair', fontStyle: 'italic', color: ink };
        return { ...el, color: ink };
      }),
    };
  }
  if (preset === 'mandalaArch') {
    const ink = palette?.ink ?? '#3D3832';
    const muted = palette?.muted ?? '#6E665A';
    const primary = colors?.ornament ?? palette?.primary ?? '#5E4923';
    const namesColor = colors?.names ?? ink;
    const accent = colors?.ornamentAccent ?? palette?.accent ?? '#A48642';
    const eyebrowColor = accent;
    return {
      background: { type: 'image', imageUrl: toSvgDataUri(mandalaArchSvg(effectivePalette)) },
      frame: { show: false, style: 'none' },
      textColor: ink,
      accentColor: accent,
      elements: baseElements.map((el) => {
        if (el.type === 'eyebrow')
          return { ...el, fontFamily: 'dmsans', fontSize: 11, y: 20, color: eyebrowColor };
        if (el.type === 'title')
          return {
            ...el,
            fontFamily: 'playfair',
            fontWeight: 'bold',
            fontStyle: 'normal',
            fontSize: 22,
            y: 24,
            color: primary,
          };
        if (el.type === 'names')
          return {
            ...el,
            fontFamily: 'playfair',
            fontStyle: 'italic',
            fontSize: 30,
            y: 33,
            color: namesColor,
          };
        if (el.type === 'date')
          return { ...el, fontFamily: 'playfair', fontSize: 18, y: 46, color: ink };
        if (el.type === 'guest') return { ...el, y: 52, color: primary };
        if (el.type === 'venue') return { ...el, y: 58, color: ink };
        if (el.type === 'message') return { ...el, color: muted };
        if (el.type === 'qr') return { ...el, y: 72 };
        return { ...el, color: ink };
      }),
    };
  }
  // marigoldGarland
  const ink = palette?.ink ?? '#2B2118';
  const muted = palette?.muted ?? '#5C4D3C';
  const primary = colors?.ornament ?? palette?.primary ?? '#5E1A22';
  const namesColor = colors?.names ?? primary;
  const accent = colors?.ornamentAccent ?? palette?.accent ?? '#9E7B30';
  return {
    background: { type: 'image', imageUrl: toSvgDataUri(marigoldGarlandSvg(effectivePalette)) },
    frame: { show: false, style: 'none' },
    textColor: ink,
    accentColor: accent,
    elements: baseElements.map((el) => {
      if (el.type === 'eyebrow')
        return {
          ...el,
          fontFamily: 'playfair',
          fontSize: 12,
          textTransform: 'none',
          letterSpacing: 0,
          y: 17,
          color: ink,
        };
      if (el.type === 'names')
        return { ...el, fontFamily: 'script', fontSize: 48, y: 25, color: namesColor };
      if (el.type === 'venue')
        return { ...el, fontFamily: 'playfair', fontSize: 14, y: 40, color: primary };
      if (el.type === 'date')
        return { ...el, fontFamily: 'playfair', fontSize: 14, y: 47, color: ink };
      if (el.type === 'title')
        return { ...el, fontFamily: 'playfair', fontSize: 16, y: 54, color: primary };
      if (el.type === 'message')
        return { ...el, fontFamily: 'playfair', fontSize: 12, y: 61, color: muted };
      if (el.type === 'qr') return { ...el, y: 74 };
      return { ...el, color: ink };
    }),
  };
}
