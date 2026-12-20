import { isDarkHex, mixHex, type Palette } from '@harusi/ui-tokens/palette';

/*
 * Family Invitation ("Mwaliko wa Familia"): the layout Tanzanian guests expect from a wedding or
 * send-off card: who invites, the guest's name, the hosts, the date split around a big day number,
 * dress-code colours, contacts and a QR marked Single / Double. The artwork is our own vector
 * drawing and recolours with the palette. Shared by the renderer and the studio preset.
 */

type Colors = { names?: string; ornament?: string; ornamentAccent?: string; frame?: string };

export interface FamilyTones {
  paper: string;
  paperEdge: string;
  gold: string;
  leaf: string;
  petal: string;
  ink: string;
  muted: string;
  names: string;
}

export function familyTones(p: Palette, colors?: Colors): FamilyTones {
  const dark = isDarkHex(p.surface);
  const accent = colors?.ornamentAccent || p.accent;
  const primary = colors?.ornament || p.primary;
  return {
    paper: dark ? p.surface : mixHex(p.surface, accent, 0.05),
    paperEdge: dark ? p.bg : mixHex(p.surface, accent, 0.2),
    gold: colors?.frame || accent,
    leaf: primary,
    petal: accent,
    ink: p.ink,
    muted: p.muted,
    names: colors?.names || p.primary,
  };
}

const PETAL = 'M0 0 C -30 -18 -32 -58 0 -82 C 32 -58 30 -18 0 0 Z';
const INNER = 'M0 0 C -19 -12 -20 -36 0 -52 C 20 -36 19 -12 0 0 Z';
const LEAF = 'M0 0 C 14 -20 42 -24 66 0 C 42 14 16 14 0 0 Z';

function flower(x: number, y: number, scale: number, turn: number, t: FamilyTones): string {
  const petals = [0, 60, 120, 180, 240, 300]
    .map(
      (a) =>
        `<g transform="rotate(${a + turn})"><path d="${PETAL}" fill="url(#fi-petal)" stroke="${mixHex(t.petal, '#FFFFFF', 0.3)}" stroke-width="1"/><path d="M0 -12 L0 -62" stroke="${mixHex(t.petal, '#FFFFFF', 0.35)}" stroke-width="0.9"/></g>`,
    )
    .join('');
  const inner = [30, 102, 174, 246, 318]
    .map(
      (a) =>
        `<path d="${INNER}" transform="rotate(${a + turn})" fill="url(#fi-inner)" stroke="${mixHex(t.petal, '#FFFFFF', 0.35)}" stroke-width="0.8"/>`,
    )
    .join('');
  const beads = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => `<circle cx="0" cy="-12" r="2.6" fill="#FFF6DA" transform="rotate(${a})"/>`)
    .join('');
  return `<g transform="translate(${x} ${y}) scale(${scale})">${petals}${inner}<circle r="15" fill="${mixHex(t.petal, '#000000', 0.3)}"/><circle r="8" fill="${t.petal}"/>${beads}</g>`;
}

function leaf(x: number, y: number, turn: number, scale: number, fill: string): string {
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})"><path d="${LEAF}" fill="${fill}"/><path d="M2 0 L58 0" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="1"/></g>`;
}

/** Flowers and trailing leaves for the top-left corner; mirrored for the top right. */
function corner(t: FamilyTones): string {
  const a = t.leaf;
  const b = mixHex(t.leaf, '#FFFFFF', 0.42);
  const c = mixHex(t.petal, '#FFFFFF', 0.25);
  const trail: [number, number, number, number, string][] = [
    [128, 48, -14, 1, a],
    [120, 62, 22, 0.85, b],
    [168, 34, 8, 0.8, c],
    [52, 128, 78, 1, a],
    [40, 132, 112, 0.85, b],
    [34, 196, 66, 0.75, a],
    [30, 204, 118, 0.7, c],
    [30, 258, 70, 0.62, b],
    [27, 268, 112, 0.58, a],
    [28, 318, 88, 0.5, b],
  ];
  const stem = `<path d="M60 70 Q22 190 28 352" stroke="${mixHex(t.leaf, '#FFFFFF', 0.25)}" stroke-width="1.6" fill="none"/><path d="M70 60 Q150 22 236 28" stroke="${mixHex(t.leaf, '#FFFFFF', 0.25)}" stroke-width="1.6" fill="none"/>`;
  const buds = [
    [232, 28, 5],
    [218, 18, 3.6],
    [28, 356, 5],
    [40, 340, 3.6],
  ]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`)
    .join('');
  return (
    stem +
    trail.map(([x, y, r, s, f]) => leaf(x, y, r, s, f)).join('') +
    buds +
    flower(118, 40, 0.62, 18, t) +
    flower(62, 74, 0.98, 0, t)
  );
}

/** `paper: false` when the organiser set a background of their own: only the ornaments are drawn. */
export function familyArtSvg(t: FamilyTones, { paper = true }: { paper?: boolean } = {}): string {
  const c = corner(t);
  const frame = (o: number, r: number) =>
    `M${o + r} ${o} H${640 - o - r} A${r} ${r} 0 0 0 ${640 - o} ${o + r} V${940 - o - r} A${r} ${r} 0 0 0 ${640 - o - r} ${940 - o} H${o + r} A${r} ${r} 0 0 0 ${o} ${940 - o - r} V${o + r} A${r} ${r} 0 0 0 ${o + r} ${o} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="940" viewBox="0 0 640 940">
<defs>
<radialGradient id="fi-paper" cx="50%" cy="45%" r="75%"><stop offset="0.45" stop-color="${t.paper}"/><stop offset="1" stop-color="${t.paperEdge}"/></radialGradient>
<linearGradient id="fi-petal" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${mixHex(t.petal, '#FFFFFF', 0.25)}"/><stop offset="1" stop-color="${mixHex(t.petal, '#FFFFFF', 0.86)}"/></linearGradient>
<linearGradient id="fi-inner" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${t.petal}"/><stop offset="1" stop-color="${mixHex(t.petal, '#FFFFFF', 0.72)}"/></linearGradient>
</defs>
${paper ? '<rect width="640" height="940" fill="url(#fi-paper)"/>' : ''}
<path d="${frame(18, 26)}" fill="none" stroke="${t.gold}" stroke-width="2.4"/>
<path d="${frame(27, 24)}" fill="none" stroke="${t.gold}" stroke-opacity="0.55" stroke-width="1"/>
<g>${c}</g>
<g transform="translate(640 0) scale(-1 1)">${c}</g>
</svg>`;
}
