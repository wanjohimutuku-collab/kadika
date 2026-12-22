import { createHash } from 'node:crypto';
import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { normalizeHex, resolvePalette, sanitizeOverrides } from '@harusi/ui-tokens/palette';
import {
  cardTemplateOf,
  defaultSender,
  eventKindLabel,
  eventKindOf,
  hostNames,
} from '@harusi/schemas';
import {
  CARD_TEMPLATES,
  cardTemplateColorsSchema,
  customCardBackgroundSchema,
  customCardDesignSchema,
  pick,
  renderTemplate,
  type CardContent,
  type CardTemplate,
  type CardTemplateColors,
  type CustomCardBackground,
} from '@harusi/schemas/card-content';
import { pickMessages } from '@harusi/i18n';
import { seatType } from '@harusi/schemas';
import { senderNameFor } from '@harusi/api-client';
import { formatIcu } from '@/lib/icu';
import { formatDateShort, formatPhone, formatTime, formatWeekday, swahiliTime } from '@/lib/format';
import { qrMatrix, qrPath, QR_QUIET_ZONE } from '@/lib/qr';
import { previewCardOnServer } from '@/lib/server-card';
import { peekShortCodeOnServer } from '@/lib/server-mock';
import {
  CARD_IMAGE_HEIGHT,
  CARD_IMAGE_WIDTH,
  CardImage,
  type CardImageModel,
} from '@/lib/card-image/templates';
import { loadCardFonts } from '@/lib/card-image/fonts';
import { cardMessageFromWhatsapp } from '@/lib/card-image/message';
import { cardDomain } from '@/lib/card-image/domain';
import { cardImageRenderQueue, QueueFullError } from '@/lib/card-image/render-queue';

export const runtime = 'nodejs';

const SAMPLE_PAYLOAD = 'v1.0192f1a0.preview0.2.1.MOCKSIG';
const SAFE_GRADIENT = /^[\w\s#%.,()+/-]{1,400}$/;
/** A studio design with inline photos is large; it comes in the POST body, capped here. */
const MAX_POST_BYTES = 4 * 1024 * 1024;

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/**
 * The shareable card image (WhatsApp media, downloads, console previews) in one of the
 * templates (ADR 058). It is a picture only: no RSVP/pay buttons; those live on `/c/[token]`.
 * With `token` (or `code`) the real card is used; query params fill in for previews.
 */
export async function GET(req: NextRequest) {
  return render(req);
}

/**
 * Same as GET, for previews of a Card Studio design that is too large for a URL (uploaded photos):
 * the query string carries the usual params, the JSON body `{ "custom": CustomCardDesign }`.
 */
export async function POST(req: NextRequest) {
  const len = Number(req.headers.get('content-length') ?? 0);
  if (len > MAX_POST_BYTES) return new Response('Payload too large', { status: 413 });
  const text = await req.text();
  if (text.length > MAX_POST_BYTES) return new Response('Payload too large', { status: 413 });
  const body = safeJson(text) as
    { custom?: unknown; background?: unknown; colors?: unknown } | undefined;
  return render(req, { custom: body?.custom, background: body?.background, colors: body?.colors });
}

async function render(
  req: NextRequest,
  opts: { custom?: unknown; background?: unknown; colors?: unknown } = {},
) {
  const url = new URL(req.url);
  const q = url.searchParams;
  const locale = (q.get('locale') === 'en' ? 'en' : 'sw') as 'sw' | 'en';
  const forceDownload = q.get('download') === '1' || q.get('download') === 'true';

  let token = q.get('token');
  if (!token && q.get('code') && q.get('preview') !== '1')
    token = peekShortCodeOnServer(q.get('code')!) || null;

  let cardView = null;
  if (token) {
    try {
      cardView = await previewCardOnServer(token);
    } catch {
      // fall back to query params
    }
  }
  const ev = cardView?.state === 'ok' ? cardView.event : null;
  const guest = cardView?.state === 'ok' ? cardView.guest : null;
  const content = (ev?.cardContent ?? {}) as CardContent;

  const isContribution =
    cardView?.cardKind === 'contribution' ||
    q.get('isContribution') === '1' ||
    q.get('kind') === 'contribution';

  const partnerA = ev?.partnerA || q.get('partnerA') || q.get('couple') || 'Asha';
  const partnerB = ev
    ? ev.partnerB || null
    : q.get('partnerB') || (q.get('partnerA') || q.get('couple') ? null : 'Juma');
  const coupleNames = ev?.coupleNames || q.get('couple') || hostNames(partnerA, partnerB);
  const eventKind = ev?.eventKind ?? q.get('eventKind') ?? 'Harusi';
  const dateStart = ev?.dateStart || q.get('date') || '2026-12-12T14:00:00Z';
  const venue =
    ev?.venueName ||
    q.get('venue') ||
    (locale === 'sw' ? 'Ukumbi Rasmi wa Sherehe' : 'Official Celebration Venue');
  const dress = ev?.dressCode || q.get('dress') || '';
  const sender = ev
    ? senderNameFor(ev, locale)
    : q.get('sender') || defaultSender(eventKind, coupleNames, 'committee', locale);
  const phoneRaw = content.sender?.phone?.trim() || ev?.committeePhone || q.get('phone') || '';
  const guestName =
    guest?.displayName || q.get('guest') || (locale === 'sw' ? 'Ndugu Mualikwa' : 'Honoured Guest');
  const shortCode = guest?.shortCode || q.get('code') || 'KH-4826';
  // Single (1 guest) or Double (2 guests) card type; family cards (3+) carry no tag.
  const seats = guest?.partySizeAllowed ?? (Number(q.get('seats')) || 0);

  let overrides = ev?.palette;
  if (!ev && q.get('palette')) {
    try {
      overrides = sanitizeOverrides(JSON.parse(q.get('palette')!));
    } catch {
      overrides = undefined;
    }
  }
  const palette = resolvePalette(ev?.themeId || q.get('theme') || 'emerald-gold', overrides);
  const coverRaw = ev ? ev.coverGradient : q.get('cover');
  const cover = coverRaw && SAFE_GRADIENT.test(coverRaw) ? coverRaw : '';

  const qTemplate = q.get('template') ?? '';
  const template = (CARD_TEMPLATES as readonly string[]).includes(qTemplate)
    ? (qTemplate as CardTemplate)
    : cardTemplateOf(content);
  const design = content.design ?? {};

  // A design sent by the studio (POST body, or `custom=` on small GET previews) wins over the saved one.
  let custom = design.custom;
  const rawCustom = opts.custom ?? (q.get('custom') ? safeJson(q.get('custom')!) : undefined);
  if (rawCustom !== undefined) {
    const parsed = customCardDesignSchema.safeParse(rawCustom);
    if (parsed.success) custom = parsed.data;
  }
  if (custom?.background?.gradient && !SAFE_GRADIENT.test(custom.background.gradient)) {
    custom = {
      ...custom,
      background: { ...custom.background, type: 'color', gradient: undefined },
    };
  }

  let background: CustomCardBackground | undefined = design.background;
  const rawBg = opts.background ?? (q.get('bg') ? safeJson(q.get('bg')!) : undefined);
  if (rawBg !== undefined) {
    const parsed = customCardBackgroundSchema.safeParse(rawBg);
    if (parsed.success) background = parsed.data;
  }
  if (background) {
    const cleanColor = background.color ? (normalizeHex(background.color) ?? undefined) : undefined;
    const cleanOverlayColor = background.overlayColor
      ? (normalizeHex(background.overlayColor) ?? undefined)
      : undefined;
    const safeGrad =
      background.gradient && SAFE_GRADIENT.test(background.gradient)
        ? background.gradient
        : undefined;
    background = {
      ...background,
      color: cleanColor,
      overlayColor: cleanOverlayColor,
      gradient: safeGrad,
      ...(background.type === 'gradient' && !safeGrad ? { type: 'color' as const } : {}),
    };
  }

  let colors: CardTemplateColors | undefined = design.colors;
  const rawColors = opts.colors ?? (q.get('colors') ? safeJson(q.get('colors')!) : undefined);
  if (rawColors !== undefined) {
    const parsed = cardTemplateColorsSchema.safeParse(rawColors);
    if (parsed.success) colors = parsed.data;
  }

  // Same eyebrow wording as the digital card (ADR 041), the organiser's own text first.
  const t = (
    pickMessages(locale, ['card'], ev?.country ?? 'TZ') as unknown as {
      card: Record<string, string>;
    }
  ).card;
  const kindName = eventKindLabel(eventKind, locale);
  const kindOfName = eventKindOf(eventKind, locale);
  const own = pick(
    isContribution ? content.contribution?.eyebrow : content.invitation?.eyebrow,
    locale,
  );
  const eyebrow = own
    ? renderTemplate(own, { hosts: coupleNames, kind: kindName.toLowerCase(), guest: guestName })
    : isContribution
      ? formatIcu(t.contribEyebrow!, { kind: kindName.toLowerCase() })
      : formatIcu(t.weddingOf!, { kind: kindName, kindOf: kindOfName });

  const valid = !Number.isNaN(Date.parse(dateStart));
  const showWhen = !isContribution || content.contribution?.show?.eventDetails !== false;
  const dayParts = valid ? formatDateShort(dateStart, locale).split(' ') : [];

  let qrD: string | null = null;
  let qrDim = 0;
  const showQr = q.get('qr') !== '0' && design.showQr !== false;
  if (!isContribution && showQr) {
    const qr = qrMatrix(
      cardView?.qrPayload || (shortCode ? `v1.preview.${shortCode}` : SAMPLE_PAYLOAD),
    );
    qrD = qrPath(qr);
    qrDim = qr.size + QR_QUIET_ZONE * 2;
  }

  // Organiser's own text (script / botanical templates), then a built-in line per card kind.
  const fill = (v: string | undefined) =>
    v
      ? renderTemplate(v, { hosts: coupleNames, guest: guestName, kind: kindName.toLowerCase() })
      : '';
  const own2 = (k: 'title' | 'message' | 'footer') => q.get(k) ?? fill(pick(design[k], locale));
  const sw = locale === 'sw';
  // Reads on its own after the guest greeting and the honoree names (no dangling subject, and the
  // occasion is not repeated: the eyebrow already names it). The sender is printed separately.
  const title =
    own2('title') ||
    (isContribution
      ? sw
        ? 'Tunakuomba kwa heshima kuchangia kufanikisha sherehe hii'
        : 'We kindly ask for your support towards this celebration'
      : sw
        ? 'Unakaribishwa kwa furaha kushiriki nasi sherehe hii'
        : 'You are warmly invited to share in this celebration');
  // No card message of their own: the WhatsApp message they send (or the default), minus the link,
  // which the image cannot carry; the caption under it has the link.
  const message =
    own2('message') ||
    cardMessageFromWhatsapp(
      pick(
        isContribution ? content.messages?.contributionWhatsapp : content.messages?.inviteWhatsapp,
        locale,
      ) ||
        q.get('wa') ||
        undefined,
      {
        guest: guestName,
        hosts: coupleNames,
        sender,
        venue,
        dress,
        code: shortCode,
        date: valid
          ? `${formatWeekday(dateStart, locale)}, ${formatDateShort(dateStart, locale)}`
          : '',
        time: valid
          ? locale === 'sw'
            ? `Saa ${swahiliTime(dateStart)}`
            : formatTime(dateStart, locale)
          : '',
      },
      { locale, contribution: isContribution },
    );
  const footer =
    own2('footer') ||
    (dress && !isContribution ? (sw ? `Mavazi: ${dress}` : `Dress: ${dress}`) : '');

  const model: CardImageModel = {
    title,
    message,
    footer,
    ownTitle: own2('title'),
    ownMessage: own2('message'),
    ownFooter: own2('footer'),
    template,
    locale,
    isContribution,
    eyebrow,
    partnerA,
    partnerB,
    guestName,
    dateLine:
      valid && showWhen
        ? `${formatWeekday(dateStart, locale)}, ${formatDateShort(dateStart, locale)}`
        : '',
    timeLine:
      valid && showWhen
        ? locale === 'sw'
          ? `Saa ${swahiliTime(dateStart)}`
          : formatTime(dateStart, locale)
        : '',
    day: showWhen ? (dayParts[0] ?? '') : '',
    month: showWhen ? (dayParts[1] ?? '') : '',
    year: showWhen ? (dayParts[2] ?? '') : '',
    weekday: valid && showWhen ? formatWeekday(dateStart, locale) : '',
    venue,
    dress,
    sender,
    phone: phoneRaw ? formatPhone(phoneRaw, ev?.country ?? 'TZ') : '',
    shortCode,
    seatLabel:
      !isContribution && seats > 0 && seatType(seats)
        ? (t[seatType(seats) === 'D' ? 'seatD' : 'seatS'] ?? '')
        : '',
    qrPath: qrD,
    qrDim,
    palette,
    cover,
    domain: cardDomain(req),
    background,
    colors,
    custom,
  };

  const file = `kadi-${shortCode.toLowerCase()}.png`;
  const isThumb = q.get('thumb') === '1';
  const width = isThumb ? Math.round(CARD_IMAGE_WIDTH / 2) : CARD_IMAGE_WIDTH;
  const height = isThumb ? Math.round(CARD_IMAGE_HEIGHT / 2) : CARD_IMAGE_HEIGHT;
  const cacheKey = createHash('sha256')
    .update(JSON.stringify({ width, height, model }))
    .digest('hex');

  try {
    const png = await cardImageRenderQueue.run(
      cacheKey,
      async () => {
        const fonts = await loadCardFonts();
        const card = await new ImageResponse(<CardImage m={model} />, {
          ...(fonts ? { fonts } : {}),
          width: CARD_IMAGE_WIDTH,
          height: CARD_IMAGE_HEIGHT,
        }).arrayBuffer();
        if (!isThumb) return new Uint8Array(card);
        // Shrink the finished picture. Do not scale the card with a CSS transform instead: next/og
        // scales its overflow and border clips twice, which cuts off the right and bottom.
        // The bytes go in as they are (next/og accepts them): it caches every `data:` URL it is given.
        const src = card as unknown as string;
        const img = new ImageResponse(<img src={src} alt="" width={width} height={height} />, {
          ...(fonts ? { fonts } : {}),
          width,
          height,
        });
        return new Uint8Array(await img.arrayBuffer());
      },
      req.signal,
    );

    return new Response(new Uint8Array(png), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        'Content-Disposition': `${forceDownload ? 'attachment' : 'inline'}; filename="${file}"`,
      },
    });
  } catch (err) {
    if (err instanceof QueueFullError) {
      return new Response('Card renderer busy', { status: 503, headers: { 'Retry-After': '1' } });
    }
    if (err instanceof Error && err.name === 'AbortError') {
      return new Response(null, { status: 499 });
    }
    console.error('[card-image] render failed', err);
    return new Response('Failed to render card image', { status: 500 });
  }
}
