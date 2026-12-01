import { isDarkHex, mixHex, type Palette } from '@harusi/ui-tokens/palette';

/*
 * Baroque Cross / Baroque Velvet — a deep velvet card with gilded baroque corner scrolls, gold
 * lettering, a script name and the guest QR at the foot (where the printed original had a wax
 * seal; the seal is drawn only on cards without a QR). Modelled on a printed confirmation
 * invitation an organiser brought us; the artwork is our own vector drawing so it recolours with
 * the palette (`primary` → velvet, `accent` → gold). `cross` puts a carved cross above the text
 * for church events (confirmations, baptisms, church weddings); `monogram` puts the hosts'
 * initials in a gold ring there instead.
 */

export type BaroqueCrest = 'cross' | 'monogram';

export interface BaroqueTones {
  velvet: string;
  velvetCenter: string;
  velvetEdge: string;
  gold: string;
  goldLight: string;
  goldDeep: string;
  /** Lettering: a warm, bright gold readable on the velvet. */
  text: string;
  names: string;
  frame: string;
}

/** Velvet and gold derived from the event palette and the organiser's separate colour overrides. */
export function baroqueTones(
  p: Palette,
  colors?: { names?: string; ornament?: string; ornamentAccent?: string; frame?: string },
): BaroqueTones {
  const primary = colors?.ornament || p.primary;
  const accent = colors?.ornamentAccent || p.accent;
  let velvet = isDarkHex(p.surface) ? p.surface : mixHex(primary, '#000000', 0.45);
  if (!isDarkHex(velvet)) velvet = mixHex(velvet, '#000000', 0.5);
  const text = mixHex(accent, '#FFE38A', 0.6);
  return {
    velvet,
    velvetCenter: mixHex(velvet, primary, 0.35),
    velvetEdge: mixHex(velvet, '#000000', 0.35),
    gold: accent,
    goldLight: mixHex(accent, '#FFF4C8', 0.6),
    goldDeep: mixHex(accent, '#000000', 0.4),
    text,
    names: colors?.names || text,
    frame: colors?.frame || primary,
  };
}

/* ---------------------------------------------------------------------------------------------
 * Artwork (shared with the studio preset, which needs it as an SVG string)
 * ------------------------------------------------------------------------------------------- */

const LEAF = 'M0 0 C 8 -9 24 -10 34 0 C 24 6 9 6 0 0 Z';
const LEAVES_OUT: [number, number, number][] = [
  [24, 172, -112],
  [20, 132, -96],
  [28, 96, -72],
  [54, 62, -48],
  [90, 42, -28],
  [130, 32, -12],
  [166, 28, -4],
];
const LEAVES_IN: [number, number, number][] = [
  [40, 152, -62],
  [46, 116, -42],
  [80, 64, -8],
  [118, 50, 8],
  [150, 46, 14],
];
const SCROLLS: [string, number][] = [
  ['M 30 200 C 16 150 20 96 52 66 C 84 36 134 26 196 32', 5],
  ['M 46 176 C 44 134 58 104 86 86', 2.5],
  ['M 70 52 C 104 40 140 40 168 50', 2.5],
  ['M 196 32 C 210 34 212 50 200 52 C 191 53 189 43 196 42', 3],
  ['M 30 200 C 32 214 16 216 14 204 C 13 195 23 193 24 200', 3],
  ['M 52 66 C 70 84 98 84 104 66 C 108 52 92 46 86 56 C 82 63 90 68 94 62', 3],
  ['M 66 96 C 82 112 80 136 64 140 C 52 143 50 128 60 128', 2.5],
];

function cornerSvg(t: BaroqueTones): string {
  const scrolls = SCROLLS.map(
    ([d, w]) =>
      `<path d="${d}" fill="none" stroke="url(#bq-gold)" stroke-width="${w}" stroke-linecap="round"/>`,
  ).join('');
  const leaf = (x: number, y: number, r: number, s: number) =>
    `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="${LEAF}" fill="url(#bq-gold)" stroke="${t.goldDeep}" stroke-width="0.8"/><path d="M3 0 L29 0" stroke="${t.goldDeep}" stroke-width="0.8"/></g>`;
  const leaves =
    LEAVES_OUT.map(([x, y, r]) => leaf(x, y, r, 1)).join('') +
    LEAVES_IN.map(([x, y, r]) => leaf(x, y, r, 0.68)).join('');
  const berries = [
    [112, 70],
    [120, 62],
    [60, 122],
    [178, 44],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="url(#bq-gold)"/>`)
    .join('');
  return `<g transform="scale(0.98)">${scrolls}${leaves}${berries}</g>`;
}

function crossSvg(t: BaroqueTones): string {
  const trefoil = (x: number, y: number, rot: number) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><circle cx="0" cy="-7" r="6.5"/><circle cx="-7" cy="1" r="6.5"/><circle cx="7" cy="1" r="6.5"/><path d="M0 -20 L5 -11 L0 -6 L-5 -11 Z"/></g>`;
  const shape = `<rect x="-8" y="-56" width="16" height="128" rx="3"/><rect x="-46" y="-30" width="92" height="16" rx="3"/>${trefoil(0, -60, 0)}${trefoil(-50, -22, -90)}${trefoil(50, -22, 90)}${trefoil(0, 76, 180)}`;
  const petals = [0, 45, 90, 135, 180, 225, 270, 315]
    .map(
      (a) =>
        `<ellipse cx="0" cy="-9" rx="4" ry="9" transform="rotate(${a})" fill="url(#bq-cross)" stroke="${t.goldDeep}" stroke-width="0.7"/>`,
    )
    .join('');
  return `<g transform="translate(320 102)">
    <g fill="#000000" opacity="0.35" transform="translate(2 3)">${shape}</g>
    <g fill="url(#bq-cross)" stroke="${t.goldDeep}" stroke-width="1">${shape}</g>
    <g fill="none" stroke="${t.goldDeep}" stroke-width="0.9" opacity="0.7"><rect x="-3.5" y="-48" width="7" height="112" rx="2"/><rect x="-38" y="-25.5" width="76" height="7" rx="2"/></g>
    <g transform="translate(0 -22)">${petals}<circle r="5.5" fill="${t.goldDeep}"/><circle r="3" fill="${t.goldLight}"/></g>
  </g>`;
}

function monogramFlourishSvg(): string {
  // Scrolls either side of the monogram ring (the letters themselves are HTML text over it).
  const side = `<path d="M 262 100 C 236 100 222 88 206 92 C 194 95 196 110 208 108" fill="none" stroke="url(#bq-gold)" stroke-width="2.5" stroke-linecap="round"/><path d="M 262 108 C 240 112 230 122 214 120" fill="none" stroke="url(#bq-gold)" stroke-width="1.8" stroke-linecap="round"/>`;
  return `${side}<g transform="translate(640 0) scale(-1 1)">${side}</g>
    <circle cx="320" cy="102" r="52" fill="none" stroke="url(#bq-gold)" stroke-width="3"/>
    <circle cx="320" cy="102" r="45" fill="none" stroke="url(#bq-gold)" stroke-width="1"/>`;
}

function defsSvg(t: BaroqueTones): string {
  return `<defs>
    <linearGradient id="bq-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="220" y2="220">
      <stop offset="0" stop-color="${t.goldLight}"/><stop offset="0.45" stop-color="${t.gold}"/>
      <stop offset="0.7" stop-color="${t.goldDeep}"/><stop offset="1" stop-color="${t.goldLight}"/>
    </linearGradient>
    <linearGradient id="bq-cross" gradientUnits="userSpaceOnUse" x1="-50" y1="-70" x2="50" y2="80">
      <stop offset="0" stop-color="${mixHex(t.goldLight, '#FFFFFF', 0.45)}"/>
      <stop offset="0.6" stop-color="${t.goldLight}"/><stop offset="1" stop-color="${t.gold}"/>
    </linearGradient>
    <radialGradient id="bq-velvet" cx="50%" cy="45%" r="75%">
      <stop offset="0" stop-color="${t.velvetCenter}"/><stop offset="0.6" stop-color="${t.velvet}"/>
      <stop offset="1" stop-color="${t.velvetEdge}"/>
    </radialGradient>
  </defs>`;
}

/** The whole 640×940 backdrop: velvet, hairline frame, four gilded corners and the crest. */
export function baroqueArtSvg(
  t: BaroqueTones,
  crest: BaroqueCrest,
  opts: { velvet?: boolean } = {},
): string {
  const corner = cornerSvg(t);
  const velvet =
    opts.velvet === false ? '' : `<rect width="640" height="940" fill="url(#bq-velvet)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="940" viewBox="0 0 640 940">
  ${defsSvg(t)}
  ${velvet}
  <rect x="14" y="14" width="612" height="912" rx="6" fill="none" stroke="${t.frame}" stroke-width="1.2" opacity="0.55"/>
  <g transform="translate(18 18)">${corner}</g>
  <g transform="translate(622 18) scale(-1 1)">${corner}</g>
  <g transform="translate(18 922) scale(1 -1)">${corner}</g>
  <g transform="translate(622 922) scale(-1 -1)">${corner}</g>
  ${crest === 'cross' ? crossSvg(t) : monogramFlourishSvg()}</svg>`;
}

/** A 120×120 gold wax seal (no lettering). */
export function sealShapeSvg(t: BaroqueTones): string {
  const pts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = 54 + 4 * Math.sin(a * 9);
    pts.push(`${(60 + r * Math.cos(a)).toFixed(1)},${(60 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `<defs><radialGradient id="bq-wax" cx="40%" cy="35%" r="70%">
      <stop offset="0" stop-color="${t.goldLight}"/><stop offset="0.55" stop-color="${t.gold}"/>
      <stop offset="1" stop-color="${t.goldDeep}"/></radialGradient></defs>
    <polygon points="${pts.join(' ')}" fill="#000000" opacity="0.35" transform="translate(2 3)"/>
    <polygon points="${pts.join(' ')}" fill="url(#bq-wax)"/>
    <circle cx="60" cy="60" r="41" fill="none" stroke="${t.goldDeep}" stroke-width="2.2" opacity="0.65"/>
    <circle cx="60" cy="60" r="38" fill="${t.goldLight}" opacity="0.18"/>`;
}

/** Works in the browser (studio preset) and in Node (card image route). */
export function svgDataUri(svg: string): string {
  const encoded =
    typeof Buffer !== 'undefined'
      ? Buffer.from(svg, 'utf8').toString('base64')
      : btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${encoded}`;
}
