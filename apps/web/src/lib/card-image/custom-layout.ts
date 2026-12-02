import {
  renderTemplate,
  splitName,
  type CardFont,
  type CardTextVar,
  type CustomElement,
  type CustomElementType,
} from '@harusi/schemas';

/**
 * Geometry shared by the Card Studio canvas (browser) and the `custom` card image (satori), so what
 * the organiser drags is exactly what guests receive. Everything is in card pixels (640×940); the
 * canvas multiplies by its on-screen scale.
 *
 * Position model: `x` is the element's horizontal anchor (its centre, left edge or right edge
 * depending on `textAlign`), `y` is its top edge, both in percent of the card.
 */
export const CARD_W = 640;
export const CARD_H = 940;
/** Margin kept between text and the card edge. */
export const EDGE = 24;
export const QR_SIZE = 110;

export const SERIF = '"Playfair Display", Georgia, serif';
export const SCRIPT = '"Mrs Saint Delafield", "Playfair Display", serif';
export const SANS = '"DM Sans", sans-serif';
export const MONO = 'ui-monospace, Menlo, Consolas, monospace';

/**
 * The card image ships three font families (assets/card-fonts). Older/extra font ids map onto the
 * closest one, so the editor never shows a font the image cannot draw.
 */
export function fontCss(font?: CardFont): string {
  switch (font) {
    case 'script':
    case 'greatvibes':
      return SCRIPT;
    case 'playfair':
    case 'cinzel':
    case 'cormorant':
      return SERIF;
    case 'mono':
      return MONO;
    default:
      return SANS;
  }
}

/** The font id the studio shows for a stored id (legacy ids collapse onto a real font). */
export function canonicalFont(font?: CardFont): 'playfair' | 'script' | 'dmsans' | 'mono' {
  switch (font) {
    case 'script':
    case 'greatvibes':
      return 'script';
    case 'playfair':
    case 'cinzel':
    case 'cormorant':
      return 'playfair';
    case 'mono':
      return 'mono';
    default:
      return 'dmsans';
  }
}

export function fontWeightOf(weight?: CustomElement['fontWeight']): number {
  switch (weight) {
    case 'medium':
      return 600;
    case 'bold':
      return 700;
    case 'black':
      return 800;
    default:
      return 400;
  }
}

const DEFAULT_SIZE: Partial<Record<CustomElementType, number>> = {
  eyebrow: 13,
  names: 36,
  title: 14,
  guest: 14,
  message: 12,
  date: 15,
  venue: 13,
  dress: 11,
  sender: 11,
  footer: 12,
  freeText: 18,
};

export function fontSizeOf(el: CustomElement): number {
  return el.fontSize ?? DEFAULT_SIZE[el.type] ?? 14;
}

const MAX_TEXT_WIDTH: Partial<Record<CustomElementType, number>> = {
  title: 480,
  message: 500,
  venue: 480,
  footer: 480,
  freeText: 520,
};

export function maxTextWidthOf(el: CustomElement): number | undefined {
  return MAX_TEXT_WIDTH[el.type];
}

export interface ElementBox {
  left: number;
  top: number;
  width: number;
  justify: 'flex-start' | 'center' | 'flex-end';
}

/** Where an element's (full-width) positioning row sits on the card, in card pixels. */
export function elementBox(el: Pick<CustomElement, 'x' | 'y' | 'textAlign'>): ElementBox {
  const ax = (el.x / 100) * CARD_W;
  const top = Math.round((el.y / 100) * CARD_H);
  const align = el.textAlign ?? 'center';
  if (align === 'left') {
    return { left: ax, top, width: Math.max(40, CARD_W - ax - EDGE), justify: 'flex-start' };
  }
  if (align === 'right') {
    return { left: EDGE, top, width: Math.max(40, ax - EDGE), justify: 'flex-end' };
  }
  const width = CARD_W - EDGE * 2;
  return { left: Math.round(ax - width / 2), top, width, justify: 'center' };
}

/**
 * QR width as a % of the card width. The organiser resizes it freely in the studio; the floor keeps it
 * scannable at the gate (64px of a 640px card), the ceiling keeps it inside the card.
 */
export const QR_DEFAULT_PCT = Math.round((QR_SIZE / CARD_W) * 1000) / 10;
export const QR_MIN_PCT = 10;
export const QR_MAX_PCT = 60;

export function clampQrPct(pct: number): number {
  return Math.round(Math.max(QR_MIN_PCT, Math.min(QR_MAX_PCT, pct)) * 10) / 10;
}

/** The QR's side in card pixels for a `qr` element (its `width` is a % of the card width). */
export function qrSizeOf(el: Pick<CustomElement, 'width'>): number {
  return Math.round((clampQrPct(el.width ?? QR_DEFAULT_PCT) / 100) * CARD_W);
}

export function imageSizeOf(el: CustomElement): { width: number; height: number } {
  return {
    width: Math.round(((el.width ?? 25) / 100) * CARD_W),
    height: Math.round(((el.height ?? 25) / 100) * CARD_H),
  };
}

/** The already-worded lines a card offers its elements (same for the editor and the image). */
export interface CardTextContext {
  locale: 'sw' | 'en';
  eyebrow: string;
  couple: string;
  /** The organiser's card-level title / message / footer; an element's own text wins over them. */
  title: string;
  message: string;
  footer: string;
  guestName: string;
  dateLine: string;
  venue: string;
  dress: string;
  sender: string;
  phone: string;
  /** Values for `{placeholders}` in the organiser's own element text. */
  vars: CardTextVars;
}

export type CardTextVars = Record<CardTextVar, string>;

/** Builds the placeholder values from the card's details; first/last name come from the guest name. */
export function cardTextVars(d: {
  guestName: string;
  hosts: string;
  partnerA: string;
  partnerB?: string | null;
  kind: string;
  date: string;
  time: string;
  venue: string;
  dress: string;
  sender: string;
  phone: string;
  code: string;
}): CardTextVars {
  const { firstName, lastName } = splitName(d.guestName);
  return {
    guest: d.guestName,
    firstName,
    lastName,
    hosts: d.hosts,
    hostA: d.partnerA,
    hostB: d.partnerB ?? '',
    kind: d.kind,
    date: d.date,
    time: d.time,
    venue: d.venue,
    dress: d.dress,
    sender: d.sender,
    phone: d.phone,
    code: d.code,
  };
}

/** The organiser's own words for this element in `locale` (the other language when that one is empty). */
export function ownText(el: CustomElement, locale: 'sw' | 'en'): string {
  const c = el.content;
  if (!c) return '';
  return (c[locale] || c[locale === 'sw' ? 'en' : 'sw'] || '').trim();
}

/** Element types whose words the organiser can type in the studio (every element that prints text). */
export const EDITABLE_TEXT_TYPES: readonly CustomElementType[] = [
  'eyebrow',
  'names',
  'title',
  'message',
  'guest',
  'date',
  'venue',
  'dress',
  'sender',
  'footer',
  'freeText',
];

/** The text an element prints when the organiser has typed nothing for it. */
export function automaticText(type: CustomElementType, ctx: CardTextContext): string {
  const sw = ctx.locale === 'sw';
  switch (type) {
    case 'eyebrow':
      return ctx.eyebrow;
    case 'names':
      return ctx.couple;
    case 'title':
      return ctx.title;
    case 'message':
      return ctx.message;
    case 'footer':
      return ctx.footer;
    case 'guest':
      return ctx.guestName;
    case 'date':
      return ctx.dateLine;
    case 'venue':
      return ctx.venue;
    case 'dress':
      return ctx.dress ? `${sw ? 'Mavazi' : 'Dress code'}: ${ctx.dress}` : '';
    case 'sender':
      return ctx.sender
        ? `${sw ? 'Kutoka' : 'From'}: ${ctx.sender}${ctx.phone ? ` · ${ctx.phone}` : ''}`
        : '';
    case 'freeText':
      return sw ? 'Maandishi Yako' : 'Your Custom Text';
    default:
      return '';
  }
}

/**
 * How the automatic text of a data element is put together, in placeholders (the studio shows it as
 * the hint). `null` for elements whose automatic text is the card's own wording.
 */
export function automaticPattern(type: CustomElementType, locale: 'sw' | 'en'): string | null {
  const sw = locale === 'sw';
  switch (type) {
    case 'names':
      return '{hosts}';
    case 'guest':
      return '{guest}';
    case 'date':
      return '{date} · {time}';
    case 'venue':
      return '{venue}';
    case 'dress':
      return sw ? 'Mavazi: {dress}' : 'Dress code: {dress}';
    case 'sender':
      return sw ? 'Kutoka: {sender} · {phone}' : 'From: {sender} · {phone}';
    default:
      return null;
  }
}

/**
 * The text an element prints, or '' when it has nothing to show (it is then skipped). The organiser's
 * own words win, with `{placeholders}` filled for this card; otherwise the automatic text.
 */
export function elementText(el: CustomElement, ctx: CardTextContext): string {
  if (!EDITABLE_TEXT_TYPES.includes(el.type)) return '';
  const typed = ownText(el, ctx.locale);
  if (typed) return renderTemplate(typed, ctx.vars);
  return automaticText(el.type, ctx);
}

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  color: string;
  letterSpacing: number;
  textTransform: 'none' | 'uppercase' | 'capitalize' | 'lowercase';
  textAlign: 'left' | 'center' | 'right';
  lineHeight: number;
  maxWidth?: number;
  /** Line breaks the organiser typed are kept; long lines still wrap. */
  whiteSpace: 'pre-line';
}

/** Card-pixel text style of an element. */
export function elementTextStyle(
  el: CustomElement,
  colors: { text: string; accent: string },
): TextStyle {
  const accentDefault = el.type === 'eyebrow' || el.type === 'date';
  return {
    fontFamily: fontCss(el.fontFamily),
    fontSize: fontSizeOf(el),
    fontWeight: fontWeightOf(el.fontWeight),
    fontStyle: el.fontStyle ?? (el.type === 'title' ? 'italic' : 'normal'),
    color: el.color || (accentDefault ? colors.accent : colors.text),
    letterSpacing: el.letterSpacing ?? (el.type === 'eyebrow' ? 3 : el.type === 'date' ? 1 : 0),
    textTransform: el.textTransform ?? (el.type === 'eyebrow' ? 'uppercase' : 'none'),
    textAlign: el.textAlign ?? 'center',
    lineHeight: el.type === 'names' ? 1.15 : 1.35,
    maxWidth: maxTextWidthOf(el),
    whiteSpace: 'pre-line',
  };
}

/**
 * Only inline images are drawn: uploads and stickers are data URIs. A remote URL would make the
 * server fetch whatever a crafted preview link points at, so it is dropped.
 */
export function safeImageSrc(src: string | undefined): string | null {
  if (!src) return null;
  return /^data:image\/(png|jpe?g|gif|svg\+xml)[;,]/i.test(src) ? src : null;
}
