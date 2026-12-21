import { eventKindLabel, eventKindOf, occasionOf, seatType } from '@harusi/schemas';
import {
  flag,
  pick,
  renderTemplate,
  senderKindOf,
  type CardContent,
} from '@harusi/schemas/card-content';
import { messages, pickMessages, type Locale } from '@harusi/i18n';
import { lightColors } from '@harusi/ui-tokens/colors';
import { mixHex, resolvePalette, type Palette } from '@harusi/ui-tokens/palette';
import { senderNameFor, type CardView } from '@harusi/api-client';
import { formatIcu } from '../icu';
import { qrMatrix, qrPath, QR_QUIET_ZONE } from '../qr';
import {
  formatClock,
  formatDate,
  formatDateShort,
  formatPhone,
  formatTime,
  formatMoney,
  formatWeekday,
  swahiliTime,
} from '../format';
import { CARD_IMAGE_HEIGHT, CARD_IMAGE_WIDTH } from '../card-image/size';
import { CLIENT_SCRIPT } from './client-script';

/**
 * The guest card as one static HTML document (ADR 014): no React, no framework runtime, inline
 * CSS and a ~10 KB vanilla script, so the first load stays well under the §7.3 100 KB budget.
 * Every dynamic string goes through `esc()`; the script reads its data from a JSON block.
 */
/** The business brand shown on the card page (ADR 036). The logo is a small cached `<img>`, never inlined. */
export interface LightBrand {
  name: string;
  logoSrc: string | null;
}

export interface LightCardOptions {
  token: string;
  locale: Locale;
  domain: string;
  brand?: LightBrand;
  /** `mock`: the browser overlays its local demo state. `api`: RSVP posts to `apiUrl`. */
  mode: 'mock' | 'api';
  apiUrl: string;
  /** Public origin of this page, for absolute link-preview URLs (WhatsApp ignores relative ones). */
  origin?: string;
}

export const esc = (v: unknown): string =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

/** The business logo as a link home, or nothing when there is none. Height is fixed so nothing jumps as it loads. */
export function brandLogo(brand?: LightBrand): string {
  if (!brand?.logoSrc) return '';
  return `<a class="brand" href="/" data-testid="card-brand"><img src="${esc(brand.logoSrc)}" alt="${esc(brand.name)}" height="28" style="height:28px;width:auto;max-width:160px;object-fit:contain"></a>`;
}

/**
 * The language chip: remembers the choice and reloads. Like every inline script of the light pages it
 * is a constant with no page data in it, so its hash can be allowed by the page's CSP (route-utils.ts).
 */
export const LANG_SCRIPT =
  "document.querySelectorAll('[data-lang]').forEach(function(b){b.onclick=function(){document.cookie='NEXT_LOCALE='+b.getAttribute('data-lang')+'; path=/; max-age=31536000; samesite=lax';location.reload()}})";

/** Safe inside <script type="application/json">: `<` can never close the tag. */
const jsonForScript = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c');

const SAFE_GRADIENT = /^[\w\s#%.,()+/-]{1,300}$/;

const ICONS = {
  shield:
    '<path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  pin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  phone:
    '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  shirt:
    '<path d="M20.4 4.7 16 3a4 4 0 0 1-8 0L3.6 4.7a1 1 0 0 0-.7 1.1l.6 3.5a1 1 0 0 0 1 .8H6V21a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V10.1h1.5a1 1 0 0 0 1-.8l.6-3.5a1 1 0 0 0-.7-1.1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.1-17.1 1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  whatsapp:
    '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  images:
    '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  x: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6m0-6 6 6"/>',
};
export const icon = (name: keyof typeof ICONS, cls = ''): string =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const c = lightColors;
const CSS = `
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
h1,h2,p{margin:0}
a{color:inherit}
[hidden]{display:none!important}
.ic{flex:none;vertical-align:-5px}
.card{max-width:32rem;margin:0 auto;background:var(--surface);overflow:hidden}
@media(min-width:768px){.card{margin:24px auto;border:1px solid var(--border);border-radius:16px}}
.card-hero{background:var(--bg);border-bottom:1px solid var(--border)}
.card-hero img{display:block;width:100%;height:auto}
.cover{position:relative;text-align:center;color:var(--hp-on-primary);background:var(--hp-primary)}
.cover:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.12),rgba(0,0,0,.38))}
.cover>div{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:28px 20px 40px}
.eyebrow{font-size:14px;letter-spacing:.2em;text-transform:uppercase;opacity:.9}
.names{font:600 44px/1.1 Georgia,"Times New Roman",serif;text-wrap:balance}
.names small{font-size:.7em}
.when{font-size:18px;font-weight:600}
.band{position:relative;height:12px;margin-top:-12px;background:var(--surface);border-radius:12px 12px 0 0}
.lead{padding:16px 20px 0;text-align:center;font-weight:600;text-wrap:balance}
.lead span{display:block;font-weight:400}
section{border-bottom:1px solid var(--border);padding:20px}
h2{font-size:18px;font-weight:600}
.trust{display:flex;flex-direction:column;gap:12px;border:1px solid var(--tb-success);background:var(--t-success);border-radius:12px;padding:12px}
.trust>div{display:flex;gap:12px;align-items:flex-start;font-size:14px}
.trust .ic{color:var(--success);width:24px;height:24px;margin-top:2px}
.muted{color:var(--muted)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 16px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--ink);font:600 16px/1 inherit;font-family:inherit;text-decoration:none;cursor:pointer}
.btn:disabled{opacity:.5}
.btn.block{width:100%}
.btn.primary{background:var(--hp-primary);border-color:var(--hp-primary);color:var(--hp-on-primary)}
.btn.accent{background:var(--surface);border:2px solid var(--hp-primary);color:var(--hp-primary)}
.btn.ghost{border-color:transparent;min-height:44px}
.btn.lg{min-height:56px;font-size:18px}
.btn:focus-visible,a:focus-visible{outline:3px solid var(--info);outline-offset:2px}
.row{display:flex;align-items:flex-start;gap:12px}
.row .ic{color:var(--hp-primary);margin-top:2px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.stack{display:flex;flex-direction:column;gap:12px}
.mt{margin-top:12px}
.banner{border-radius:12px;padding:12px;font-size:15px;border:1px solid var(--border)}
.banner.success{background:var(--t-success);border-color:var(--tb-success)}
.banner.info{background:var(--t-info);border-color:var(--tb-info)}
.banner.offline{background:var(--t-warning);border-color:var(--tb-warning)}
.banner.error{background:var(--t-danger);border-color:var(--tb-danger)}
.banner.warning{background:var(--t-warning);border-color:var(--tb-warning)}
.offline-bar{background:var(--ink);color:var(--surface);text-align:center;font-size:14px;font-weight:600;padding:8px 16px}
.summary{display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid var(--border);border-radius:12px;padding:12px;font-weight:600}
.panel{display:flex;flex-direction:column;gap:12px;border:1px solid var(--border);border-radius:12px;padding:12px}
.stepper{display:flex;align-items:center;justify-content:space-between;gap:12px}
.stepper b{font-size:28px;min-width:2ch;text-align:center}
.stepper .btn{width:56px;padding:0;font-size:24px}
.qr{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}
.qrbox{background:#fff;border:1px solid var(--border);border-radius:12px;padding:12px}
.qrbox svg{display:block;width:232px;height:232px;background:#fff}
.code{font:700 36px/1.1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em}
.seat-tag{display:inline-block;margin-top:8px;padding:2px 12px;border:1.5px solid currentColor;border-radius:999px;font-weight:700;font-size:13px;letter-spacing:.12em;text-transform:uppercase}
.hint{display:inline-flex;align-items:center;gap:8px;border-radius:999px;background:var(--t-accent);padding:6px 12px;font-size:14px;font-weight:500}
.qr .actions{display:grid;grid-template-columns:1fr;gap:8px;width:100%}
@media(min-width:420px){.qr .actions{grid-template-columns:1fr 1fr}}
.problem{min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;max-width:32rem;margin:0 auto}
.problem h1{font-size:24px}
footer{display:flex;flex-direction:column;align-items:center;gap:12px;padding:24px 20px;font-size:14px;background:var(--bg)}
footer nav{display:flex;flex-wrap:wrap;gap:4px 16px;justify-content:center}
footer nav a{min-height:44px;display:inline-flex;align-items:center}
.brand{display:inline-flex;align-items:center;min-height:40px;margin-bottom:4px}
.lang{display:inline-flex;border:1px solid var(--border);border-radius:999px;overflow:hidden}
.lang button{min-height:44px;min-width:56px;border:0;background:var(--surface);color:var(--ink);font:600 14px inherit;font-family:inherit;cursor:pointer}
.lang button[aria-pressed=true]{background:var(--ink);color:var(--surface)}
.msg{display:flex;flex-direction:column;gap:8px}
.prog{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}
.prog li{display:flex;gap:12px}
.prog b{min-width:5.5ch}
.bar{height:10px;border-radius:999px;background:var(--border);overflow:hidden}
.bar span{display:block;height:100%;background:var(--hp-primary)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.ref-line{font-size:13px;line-height:1.4;color:var(--muted);text-align:center;max-width:100%;overflow-wrap:anywhere}
.ref-link{text-decoration:underline;text-underline-offset:3px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:4px 0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media print{.no-print{display:none!important}.card{border:0;margin:0}}
`;

export type Msg = Record<string, string>;

/** Every colour the page uses, resolved once: preset + the event's overrides + banner tints. */
function paletteCss(p: Palette): string {
  const tint = (status: string, amount: number) => mixHex(p.surface, status, amount);
  const status = { success: c.success, warning: c.warning, danger: c.danger, info: c.info };
  const vars = [
    `--hp-primary:${p.primary}`,
    `--hp-on-primary:${p.onPrimary}`,
    `--hp-accent:${p.accent}`,
    `--bg:${p.bg}`,
    `--surface:${p.surface}`,
    `--ink:${p.ink}`,
    `--muted:${p.muted}`,
    `--border:${p.border}`,
    `--success:${c.success}`,
    `--t-accent:${tint(p.accent, 0.14)}`,
    ...Object.entries(status).flatMap(([k, v]) => [
      `--t-${k}:${tint(v, 0.1)}`,
      `--tb-${k}:${tint(v, 0.4)}`,
    ]),
  ];
  return `:root{${vars.join(';')}}`;
}

function fmt(tpl: string, values: Record<string, string | number> = {}): string {
  return formatIcu(tpl, values);
}

export function langChip(locale: Locale): string {
  const common = messages[locale].common as unknown as Record<string, unknown>;
  const names = common.languageName as Record<Locale, string>;
  const b = (l: Locale) =>
    `<button type="button" data-lang="${l}" aria-pressed="${locale === l}" lang="${l}" aria-label="${l.toUpperCase()}, ${esc(fmt(String(common.switchTo), { lang: names[l] }))}">${l.toUpperCase()}</button>`;
  return `<div class="lang no-print" role="group" aria-label="${esc(String(common.language))}">${b('sw')}${b('en')}</div>`;
}

export function shell(opts: {
  locale: Locale;
  title: string;
  description?: string;
  head?: string;
  palette: Palette;
  body: string;
  script?: string;
}): string {
  return `<!doctype html><html lang="${opts.locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(opts.title)}</title>${opts.description ? `<meta name="description" content="${esc(opts.description)}">` : ''}
<meta name="theme-color" content="${opts.palette.primary}">${opts.head ?? ''}<style>${paletteCss(opts.palette)}${CSS}</style></head>
<body>${opts.body}${opts.script ?? ''}</body></html>`;
}

/** Invalid / reissued / unavailable token page (§17.6 visible states). */
export function renderProblem(
  state: 'invalid' | 'reissued' | 'error',
  o: Pick<LightCardOptions, 'locale' | 'domain' | 'brand'>,
): string {
  const m = messages[o.locale] as unknown as { card: Msg; states: Msg };
  const title = state === 'error' ? m.states.errorTitle! : m.card[`${state}Title`]!;
  const body = state === 'error' ? m.states.errorBody! : m.card[`${state}Body`]!;
  return shell({
    locale: o.locale,
    title,
    palette: resolvePalette(undefined),
    body: `<main class="problem" data-testid="card-${state}">${brandLogo(o.brand)}
<span aria-hidden="true" style="color:var(--warning)">${icon('x', 'big').replace('width="24" height="24"', 'width="56" height="56"')}</span>
<h1>${esc(title)}</h1><p>${esc(body)}</p>
<a class="btn" href="/k">${esc(m.card.enterCodeInstead)}</a>
<p class="muted" style="font-size:14px">${icon('shield')} ${esc(m.card.trustNever)}</p>
<p class="muted" style="font-size:14px">${esc(o.domain)}</p>${langChip(o.locale)}</main>
<script>${LANG_SCRIPT}</script>`,
  });
}

/**
 * Who sent this, how to call them, and that we never ask for secrets (§17.6, P1/P7). Shared by the
 * card and the Kumbukumbu page (ADR 050).
 */
export function trustStrip(view: CardView, locale: Locale, domain: string): string {
  const event = view.event!;
  const t = (pickMessages(locale, ['card'], event.country ?? 'TZ') as unknown as { card: Msg })
    .card;
  const content = (event.cardContent ?? {}) as CardContent;
  const sender = senderNameFor(event, locale);
  const phoneRaw = content.sender?.phone?.trim() || event.committeePhone || '';
  const phone = formatPhone(phoneRaw, event.country ?? 'TZ');
  const telHref = phoneRaw.replace(/[^\d+]/g, '');
  const fromCommittee = senderKindOf(content) === 'committee';
  const trustLine = pick(content.sender?.trustLine, locale);
  return `<section id="hp-trust-section" style="padding-top:16px"><div class="trust" data-testid="trust-strip"><div>${icon('shield')}<div><p><b>${esc(trustLine ? renderTemplate(trustLine, { sender }) : fmt(t.trustSender!, { sender }))}</b></p>${phoneRaw ? `<p>${esc(fmt(fromCommittee ? t.trustCommitteePhone! : t.trustContactPhone!, { phone }))}</p>` : ''}<p class="muted">${esc(fmt(t.trustDomain!, { domain }))}</p><p class="muted" style="margin-top:4px">${esc(t.trustNever)}</p></div></div>
${phoneRaw ? `<a class="btn block" href="tel:${esc(telHref)}" aria-label="${esc(fmt(fromCommittee ? t.callCommittee! : t.callContact!, { phone }))}">${icon('phone').replace('width="24" height="24"', 'width="16" height="16"')} ${esc(t.call)}</a>` : ''}</div></section>`;
}

export function renderCard(view: CardView, o: LightCardOptions): string {
  const { locale } = o;
  const event = view.event!;
  const m = pickMessages(
    locale,
    ['card', 'states', 'common', 'memories'],
    event.country ?? 'TZ',
  ) as unknown as {
    card: Msg;
    states: Msg;
    common: Msg;
    memories: Msg;
  };
  const t = m.card;
  const cur = event.currency ?? 'TZS';
  const guest = view.guest!;
  const isContribution = view.cardKind === 'contribution';

  // What the organiser wrote (ADR 029). Every piece falls back to the built-in wording.
  const content = (event.cardContent ?? {}) as CardContent;
  const inv = content.invitation ?? {};
  const con = content.contribution ?? {};
  const L = (v?: { sw?: string; en?: string }) => pick(v, locale);
  const kindName = eventKindLabel(event.eventKind, locale);
  const kindLower = kindName.toLowerCase();
  // "harusi ya" / "uchumba wa" / "wedding of": the little word agrees with the kind (ADR 041)
  const kindOfName = eventKindOf(event.eventKind, locale);
  // Built-in wording per card category (uchumba, send-off); the organiser's own text always wins.
  const occasion = occasionOf(event.eventKind);
  const occBody =
    occasion === 'engagement'
      ? t.occEngagementBody
      : occasion === 'sendoff'
        ? t.occSendoffBody
        : // Events made before kinds existed (no kind) keep their cards as they were.
          occasion === 'wedding' && event.eventKind?.trim()
          ? t.occWeddingBody
          : undefined;
  const occContrib =
    occasion === 'engagement'
      ? t.occEngagementContrib
      : occasion === 'sendoff'
        ? t.occSendoffContrib
        : undefined;
  const senderKind = senderKindOf(content);
  // the organiser's own wording wins; the stored default is Swahili, so it is re-worded for an English reader
  const sender = senderNameFor(event, locale);
  const phoneRaw = content.sender?.phone?.trim() || event.committeePhone || '';
  const phone = formatPhone(phoneRaw, event.country ?? 'TZ');
  const telHref = phoneRaw.replace(/[^\d+]/g, '');
  const vars = {
    guest: guest.displayName,
    hosts: event.coupleNames,
    kind: kindLower,
    sender,
    phone,
    venue: event.venueName,
    date: formatDate(event.dateStart, locale),
  };
  const say = (tpl: string) => renderTemplate(tpl, vars);
  const paras = (text: string, cls = '') =>
    text
      .split(/\n+/)
      .filter((p) => p.trim())
      .map((p) => `<p${cls}>${esc(say(p))}</p>`)
      .join('');
  const shown = (
    flags: Record<string, boolean | undefined> | undefined,
    key: string,
    fallback = true,
  ) => flag(flags, key, fallback);

  const people = (n: number) => fmt(m.common.people!, { count: n });
  const answered = view.rsvp.status !== 'pending';
  const rsvpOpen = view.rsvpOpen && !view.eventPassed;
  const partyMax = Math.max(1, guest.partySizeAllowed);
  const partyShown = Math.max(1, view.rsvp.partySize || partyMax);
  const refCampaign =
    (event.eventKind ?? 'event')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'event';
  const refHref =
    event.showReferralFooter && event.referralCode
      ? `/login?utm_source=guest_card&utm_medium=referral&utm_campaign=${encodeURIComponent(refCampaign)}&ref=${encodeURIComponent(event.referralCode)}`
      : null;
  const refCopy =
    locale === 'sw'
      ? 'Imetengenezwa na Kadi Sasa. Tengeneza kadi yako'
      : 'Made with Kadi Sasa. Create your card';

  const qr = view.qrPayload && !isContribution ? qrMatrix(view.qrPayload) : null;
  const qrDim = qr ? qr.size + QR_QUIET_ZONE * 2 : 0;
  const qrD = qr ? qrPath(qr) : '';
  // Only an http(s) link is used as given: `esc()` stops markup, not a `javascript:` scheme.
  const mapHref =
    event.venueMapUrl && /^https?:\/\//i.test(event.venueMapUrl.trim())
      ? event.venueMapUrl.trim()
      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(event.venueName)}`;
  const time =
    locale === 'sw'
      ? `Saa ${swahiliTime(event.dateStart)} (${formatClock(event.dateStart)})`
      : formatTime(event.dateStart, locale);

  const calendarButton = shown(inv.show, 'calendar')
    ? `<button type="button" class="btn" id="hp-cal">${esc(t.addCalendar)}</button>\n`
    : '';
  const qrSection =
    qr && shown(inv.show, 'qr')
      ? `<section class="qr" id="hp-qr" aria-labelledby="qr-title"${view.rsvp.status === 'declined' ? ' hidden' : ''}>
<h2 id="qr-title">${esc(t.qrTitle)}</h2>
<div class="qrbox" data-testid="qr-block"><svg role="img" aria-label="${esc(fmt(t.qrAlt!, { code: guest.shortCode }))}" viewBox="0 0 ${qrDim} ${qrDim}" shape-rendering="crispEdges"><rect width="${qrDim}" height="${qrDim}" fill="#FFFFFF"/><path d="${qrD}" fill="#000000"/></svg></div>
<p><span class="muted" style="font-size:14px;display:block">${esc(t.codeLabel)}</span><span class="code" data-testid="short-code">${esc(guest.shortCode)}</span>${!isContribution && seatType(partyMax) ? `<br><span class="seat-tag" data-testid="seat-type">${esc(seatType(partyMax) === 'D' ? t.seatD! : t.seatS!)}</span>` : ''}</p>
<p class="muted" style="font-size:14px">${esc(t.codeHelp)}</p>
<p class="hint">${icon('sun').replace('width="24" height="24"', 'width="16" height="16"')} ${esc(t.brightnessHint)}</p>
${view.isMock ? `<p class="muted" style="font-size:12px">${esc(t.mockToken)}</p>` : ''}
<div class="actions no-print">
<button type="button" class="btn primary" id="hp-share-wa" data-testid="share-whatsapp">${icon('whatsapp')} ${esc(t.shareWhatsapp || 'Shiriki WhatsApp')}</button>
<button type="button" class="btn" id="hp-dl-card" data-testid="download-card">${esc(t.downloadCard || 'Pakua kadi kamili')}</button>
<button type="button" class="btn" id="hp-dl-qr" data-testid="download-qr">${esc(t.downloadQr)}</button>
${calendarButton}<button type="button" class="btn" id="hp-install">${esc(t.addHome)}</button>
<button type="button" class="btn" id="hp-print">${esc(t.savePdf)}</button>
</div><p id="hp-install-hint" class="muted" style="font-size:14px" role="status" hidden>${esc(t.installHint)}</p>
</section>`
      : '';

  const rsvpQuestion = L(inv.rsvpQuestion) ?? t.rsvpQuestion!;
  const rsvpYes = L(inv.rsvpYesLabel) ?? t.rsvpYes!;
  const rsvpNo = L(inv.rsvpNoLabel) ?? t.rsvpNo!;
  const rsvpBody = view.eventPassed
    ? `<div class="banner info"><b>${esc(t.eventPassedTitle)}</b><br>${esc(t.eventPassedBody)}</div>`
    : `<h2 id="rsvp-title">${esc(say(rsvpQuestion))}</h2>
<div id="hp-rsvp-banner" class="banner" hidden></div>
<p id="hp-saving" class="muted mt" role="status" hidden>${esc(t.rsvpSaving)}</p>
<div id="hp-rsvp-summary" class="summary mt" data-testid="rsvp-summary"${answered ? '' : ' hidden'}>
<span><span id="hp-rsvp-icon" aria-hidden="true">${view.rsvp.status === 'declined' ? '✖' : '✔'}</span> <span id="hp-rsvp-text">${esc(view.rsvp.status === 'confirmed' ? fmt(t.confirmedCompact!, { people: people(view.rsvp.partySize ?? 1) }) : t.declinedCompact)}</span></span>
<button type="button" class="btn ghost" id="hp-change"${rsvpOpen ? '' : ' hidden'}>${esc(t.changeAnswer)}</button></div>
${refHref ? `<p id="hp-rsvp-referral" class="ref-line mt" data-testid="rsvp-referral"${answered ? '' : ' hidden'}><a class="ref-link" href="${esc(refHref)}" data-ref-link="rsvp">${esc(refCopy)}</a></p>` : ''}
${!rsvpOpen && !answered ? `<div class="banner warning mt">${esc(t.rsvpClosed)}</div>` : ''}
<div id="hp-rsvp-form" class="stack mt"${answered || !rsvpOpen ? ' hidden' : ''}>
${event.rsvpDeadline ? `<p class="muted" style="font-size:14px">${esc(fmt(t.rsvpDeadline!, { date: formatDateShort(event.rsvpDeadline, locale) }))}</p>` : ''}
<div id="hp-party-panel" class="panel" hidden>
<div class="stepper"><span id="hp-party-label">${esc(t.partySize)}<br><span class="muted" style="font-size:14px">${esc(fmt(t.partySizeHelp!, { max: partyMax }))}</span></span>
<span class="stepper"><button type="button" class="btn" id="hp-dec" aria-label="${esc(t.decrease)}">−</button><b id="hp-party-count" aria-live="polite">${partyShown}</b><button type="button" class="btn" id="hp-inc" aria-label="${esc(t.increase)}">+</button></span></div>
<button type="button" class="btn primary lg block" id="hp-send" data-testid="rsvp-submit">${esc(t.sendAnswer)}</button></div>
<div id="hp-answer-row" class="grid2"><button type="button" class="btn primary lg" id="hp-yes" data-testid="rsvp-yes">${esc(say(rsvpYes))}</button><button type="button" class="btn accent lg" id="hp-no" data-testid="rsvp-no">${esc(say(rsvpNo))}</button></div>
</div>`;

  const payHref = `/c/${encodeURIComponent(view.token)}/pay`;
  const pledgeSummary =
    view.pledge && view.pledge.amount > 0
      ? `<p data-testid="pledge-summary">${esc(fmt(t.pledgeSummary!, { pledged: formatMoney(view.pledge.amount, cur), paid: formatMoney(view.pledge.paid, cur), balance: formatMoney(view.pledge.balance, cur) }))}</p>`
      : `<p class="muted">${esc(t.pledgeNone)}</p>`;
  const paidInFull = !!view.pledge && view.pledge.amount > 0 && view.pledge.balance === 0;
  // Guests pay the hosts directly (ADR 043): the card lists where to send it, unless paying through
  // us was switched back on.
  const payTo = (con.payTo ?? []).filter((a) => a.account.trim());
  const payDirect = `<div class="panel mt" data-testid="pay-to"><p><b>${esc(t.payToTitle)}</b></p>${
    payTo.length
      ? `<ul class="stack" style="list-style:none;padding:0;margin:8px 0 0">${payTo
          .map(
            (a) =>
              `<li><b>${esc(a.label)}</b>: <span style="font-variant-numeric:tabular-nums">${esc(a.account)}</span>${a.name ? ` <span class="muted">(${esc(a.name)})</span>` : ''}</li>`,
          )
          .join('')}</ul>`
      : `<p class="muted mt">${esc(t.payToNone)}</p>`
  }<p class="muted mt" style="font-size:14px">${esc(t.payToDirect)}</p></div>`;
  const payButton = paidInFull
    ? `<p class="mt"><b>✔ ${esc(t.pledgePaidInFull)}</b></p>`
    : event.onlinePay
      ? `<a class="btn primary block mt" href="${payHref}" data-testid="pay-link">${esc(t.pay)}</a>`
      : payDirect;

  // An invitation (wedding, send-off, engagement…) never asks for money: contributions have their own
  // card, which the host can make for any kind of event.

  const target = event.contributionTarget ?? 0;
  const collected = view.contributionCollected ?? null;
  const suggested = (con.suggestedAmounts ?? []).filter((n) => n > 0);
  const contributionSection = isContribution
    ? `<section class="no-print" data-testid="contribution-section"><h2>${esc(L(con.title) ? say(L(con.title)!) : t.pledgeTitle)}</h2>${
        event.pledgesEnabled
          ? `${shown(con.show, 'target') && target > 0 ? `<p class="mt" data-testid="contribution-target"><b>${esc(fmt(t.contribTarget!, { target: formatMoney(target, cur) }))}</b></p>` : ''}${
              shown(con.show, 'progress', false) && target > 0 && collected !== null
                ? `<div class="bar mt" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round((collected / target) * 100))}" aria-label="${esc(fmt(t.contribProgress!, { collected: formatMoney(collected, cur), target: formatMoney(target, cur) }))}"><span style="width:${Math.min(100, Math.round((collected / target) * 100))}%"></span></div><p class="muted" style="font-size:14px">${esc(fmt(t.contribProgress!, { collected: formatMoney(collected, cur), target: formatMoney(target, cur) }))}</p>`
                : ''
            }${con.deadline ? `<p class="muted mt" style="font-size:14px">${esc(fmt(t.contribDeadline!, { date: formatDateShort(`${con.deadline}T12:00:00Z`, locale) }))}</p>` : ''}${pledgeSummary.replace('<p ', '<p class="mt" ')}${
              suggested.length && !paidInFull
                ? `<p class="mt"><b>${esc(t.contribSuggested)}</b></p><div class="chips">${suggested.map((n) => (event.onlinePay ? `<a class="btn" href="${payHref}?amount=${n}" data-testid="suggested-amount">${esc(formatMoney(n, cur))}</a>` : `<span class="btn" data-testid="suggested-amount">${esc(formatMoney(n, cur))}</span>`)).join('')}</div>`
                : ''
            }${payButton}${L(con.payNote) ? paras(L(con.payNote)!, ' class="muted mt"') : ''}`
          : `<div class="banner warning mt">${esc(t.contribClosed)}</div>`
      }</section>`
    : '';

  const hasPhone = !!phoneRaw;
  const fromCommittee = senderKind === 'committee';
  const trust = trustStrip(view, locale, o.domain);
  const memoriesSubtitle =
    locale === 'sw' ? 'Tazama picha za kumbukumbu za harusi' : 'Open the private photo gallery';
  const memoriesLink = view.memoriesAvailable
    ? `<section class="no-print"><a class="btn accent block" style="justify-content:space-between;padding:12px 16px;min-height:60px;text-align:left" href="/c/${encodeURIComponent(view.token)}/kumbukumbu" data-testid="card-memories"><span style="display:flex;align-items:center;gap:12px">${icon('images')}<span><span style="display:block;font-weight:700">${esc(m.memories.openCardMemories)}</span><span style="display:block;font-size:13px;font-weight:400;color:var(--muted)">${esc(memoriesSubtitle)}</span></span></span><span aria-hidden="true">→</span></a></section>`
    : '';

  const confirmed = view.rsvp.status === 'confirmed';
  const rsvpSection =
    !isContribution && shown(inv.show, 'rsvp')
      ? `<section id="hp-rsvp-section" aria-labelledby="rsvp-title">${rsvpBody}</section>`
      : '';

  const eyebrow = isContribution
    ? L(con.eyebrow)
      ? say(L(con.eyebrow)!)
      : fmt(t.contribEyebrow!, { kind: kindLower })
    : L(inv.eyebrow)
      ? say(L(inv.eyebrow)!)
      : fmt(t.weddingOf!, { kind: kindName, kindOf: kindOfName });
  const lead = isContribution
    ? `<p class="lead">${esc(L(con.greeting) ? say(L(con.greeting)!) : fmt(t.contribGreeting!, { guest: guest.displayName, couple: event.coupleNames, kindOf: kindOfName.toLowerCase() }))}</p>`
    : L(inv.greeting)
      ? `<p class="lead">${esc(say(L(inv.greeting)!))}</p>`
      : event.greeting
        ? `<p class="lead">${esc(event.greeting)}.<span><b>${esc(fmt(t.dearGuest!, { guest: guest.displayName }))}</b></span></p>`
        : `<p class="lead">${esc(fmt(t.invitesYou!, { guest: guest.displayName }))}</p>`;
  const message = isContribution
    ? `<section class="msg">${paras(L(con.message) ?? occContrib ?? t.contribMessage!)}</section>`
    : L(inv.body)
      ? `<section class="msg">${paras(L(inv.body)!)}</section>`
      : occBody
        ? `<section class="msg">${paras(occBody)}</section>`
        : '';
  const programme =
    !isContribution && inv.programme?.length
      ? `<section><h2>${esc(t.programmeTitle)}</h2><ul class="prog" data-testid="programme">${inv.programme.map((p) => `<li><b>${esc(p.time)}</b><span>${esc(say(p.title))}</span></li>`).join('')}</ul></section>`
      : '';
  const venueNote = L(inv.venueNote) ?? event.extraNote;
  const venueSection = isContribution
    ? shown(con.show, 'eventDetails')
      ? `<section><p class="row">${icon('pin')}<span>${esc(fmt(t.contribWhen!, { date: formatDate(event.dateStart, locale), venue: event.venueName }))}</span></p></section>`
      : ''
    : `<section><div class="row">${icon('pin')}<div><p class="muted" style="font-size:14px">${esc(t.venue)}</p><p style="font-size:18px;font-weight:600">${esc(event.venueName)}</p></div></div>
${shown(inv.show, 'map') ? `<a class="btn block mt" href="${esc(mapHref)}" target="_blank" rel="noopener noreferrer">${esc(t.openMap)}</a>` : ''}
${event.dressCode && shown(inv.show, 'dressCode') ? `<p class="row mt">${icon('shirt')}<span>${esc(fmt(t.dressCode!, { dressCode: event.dressCode }))}</span></p>` : ''}
${L(inv.dressNote) ? paras(L(inv.dressNote)!, ' class="muted mt"') : ''}
${venueNote ? paras(venueNote, ' class="muted mt"') : ''}</section>`;
  const closing = isContribution
    ? [L(con.thanks), L(con.closing)]
        .filter(Boolean)
        .map((x) => paras(x!))
        .join('')
    : L(inv.closing)
      ? paras(L(inv.closing)!)
      : '';
  const closingSection = closing
    ? `<section class="msg" data-testid="closing">${closing}</section>`
    : '';
  const footerNote =
    !isContribution && L(inv.footerNote) ? paras(L(inv.footerNote)!, ' class="muted"') : '';
  const privacyHref = event.country === 'KE' ? '/ke/privacy' : '/privacy';

  const enc = encodeURIComponent(view.token);
  const cardImgPath = `/api/card-image?token=${enc}&locale=${locale}`;
  const title = isContribution
    ? fmt(t.contribMeta!, {
        couple: event.coupleNames,
        kind: kindLower,
        kindOf: kindOfName.toLowerCase(),
      })
    : fmt(t.metaTitle!, { couple: event.coupleNames, kind: kindName, kindOf: kindOfName });
  const body = `<div id="hp-offline" class="offline-bar" role="status" hidden>${esc(m.states.offlineCached)}</div>
<main class="card" data-testid="guest-card" data-card-kind="${isContribution ? 'contribution' : 'invitation'}">
<h1 class="sr">${esc(title)}</h1>
<div class="card-hero"><img src="${esc(cardImgPath)}" alt="${esc(event.coupleNames)}" width="${CARD_IMAGE_WIDTH}" height="${CARD_IMAGE_HEIGHT}" loading="eager" decoding="async" data-testid="guest-card-image"></div>
${lead}
${message}
${trust}
${memoriesLink}
${confirmed ? qrSection : ''}
${venueSection}
${programme}
${rsvpSection}
${confirmed ? '' : qrSection}
${contributionSection}
${closingSection}
<footer class="no-print">${langChip(locale)}<nav><a href="${privacyHref}">${esc(t.privacyLink)}</a><a href="/programu" data-testid="card-app-link">${esc(t.appLink)}</a>${hasPhone ? `<a href="tel:${esc(telHref)}">${esc(fromCommittee ? t.footerContact : t.footerContactGeneric)} · ${esc(phone)}</a>` : ''}</nav>${footerNote}${brandLogo(o.brand)}<p class="muted">${esc(o.domain)}</p>${refHref ? `<p class="ref-line" data-testid="card-referral-footer"><a class="ref-link" href="${esc(refHref)}" data-ref-link="footer">${esc(refCopy)}</a></p>` : ''}<button type="button" id="hp-optout" class="btn" data-testid="stop-reminders" style="margin-top:8px">${esc(t.stopReminders)}</button><p id="hp-optout-msg" class="muted" style="font-size:14px" role="status" hidden></p></footer>
</main>`;

  // Strings and state the script needs (no ICU in the browser: plurals are pre-split here).
  const palette = resolvePalette(event.themeId, event.palette);
  const T: Record<string, string> = { ...pickKeys(t, SCRIPT_KEYS) };
  T.people1 = people(1);
  T.peopleN = people(2).replace('2', '{n}');
  const data = {
    t: T,
    s: {
      token: view.token,
      mode: o.mode,
      api: o.apiUrl,
      sw: true,
      cardKind: isContribution ? 'contribution' : 'invitation',
      partyShown,
      partyMax,
      rsvpOpen,
      qrDim,
      qrPath: qrD,
      shortCode: guest.shortCode,
      guestName: guest.displayName,
      start: event.dateStart,
      couple: event.coupleNames,
      eventKind: refHref ? refCampaign : '',
      referralCode: refHref ? (event.referralCode ?? '') : '',
      country: event.country ?? 'TZ',
      kind: eventKindLabel(event.eventKind, locale),
      kindOf: kindOfName,
      eyebrow,
      venue: event.venueName,
      dress: event.dressCode ?? '',
      domain: o.domain,
      primaryColor: palette.primary,
      onPrimaryColor: palette.onPrimary,
      surfaceColor: palette.surface,
      inkColor: palette.ink,
      coverGradient:
        event.coverGradient && SAFE_GRADIENT.test(event.coverGradient) ? event.coverGradient : '',
      dateText: `${formatWeekday(event.dateStart, locale)} ${formatDate(event.dateStart, locale)}`,
      timeText: time,
      senderName: sender,
    },
  };

  const description = isContribution
    ? fmt(t.contribMetaDescription!, { sender })
    : fmt(t.metaDescription!, {
        date: formatDate(event.dateStart, locale),
        venue: event.venueName,
      });
  // The link preview is the guest's real card in the organiser's chosen template (ADR 058), the
  // same PNG WhatsApp media sends, not a generic design.
  const ogImage = `${o.origin ?? `https://${o.domain}`}${cardImgPath}`;
  return shell({
    locale,
    title,
    description,
    palette,
    head: `<link rel="manifest" href="/c/${enc}/manifest.webmanifest"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${esc(ogImage)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="${CARD_IMAGE_WIDTH}"><meta property="og:image:height" content="${CARD_IMAGE_HEIGHT}"><meta name="twitter:card" content="summary_large_image">`,
    body,
    script: `<script type="application/json" id="hp-data">${jsonForScript(data)}</script><script>${CLIENT_SCRIPT}</script>`,
  });
}

const SCRIPT_KEYS = [
  'stopRemindersDone',
  'stopRemindersFailed',
  'confirmedCompact',
  'declinedCompact',
  'rsvpConfirmedBody',
  'rsvpDeclinedBody',
  'rsvpQueued',
  'rsvpClosed',
  'rsvpFailed',
  'calendarTitle',
  'dressCode',
  'codeLabel',
  'shareWhatsapp',
  'downloadCard',
  'shareCardText',
  'invitesYou',
  'metaTitle',
];

function pickKeys(src: Msg, keys: string[]): Msg {
  return Object.fromEntries(keys.map((k) => [k, src[k] ?? '']));
}
