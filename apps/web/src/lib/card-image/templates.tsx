import type {
  CardTemplate,
  CardTemplateColors,
  CustomCardBackground,
  CustomCardDesign,
} from '@harusi/schemas';
import { readableTextOn, type Palette } from '@harusi/ui-tokens/palette';
import { backgroundContainerStyle, CardBackgroundPhoto } from './background';
import { BotanicalCard, ScriptCard } from './templates-text';
import {
  FloralCornerCard,
  MandalaArchCard,
  MarigoldGarlandCard,
  WildflowerArchCard,
} from './templates-ornate';
import { CustomCard } from './templates-custom';
import { BaroqueCard } from './templates-baroque';
import { FamilyInviteCard } from './templates-family';

/**
 * The two shareable card-image designs (ADR 058), rendered by `next/og` (satori) at 640×940.
 * Both work for every occasion: the copy (eyebrow, names, guest line) changes, the layout doesn't.
 * The image is a picture, not a page: it never draws RSVP / pay / share buttons. Those exist only
 * on the digital card at `/c/[token]`, which the message link opens. Satori needs `display:flex`
 * on every element with more than one child.
 */
export interface CardImageModel {
  template: CardTemplate;
  locale: 'sw' | 'en';
  isContribution: boolean;
  /** "HARUSI YA", "SEND-OFF YA", "KADI YA MCHANGO"… already in the reader's language. */
  eyebrow: string;
  partnerA: string;
  partnerB: string | null;
  guestName: string;
  /** e.g. "Jumamosi, 12 Des 2026". */
  dateLine: string;
  /** e.g. "Saa 8 mchana". */
  timeLine: string;
  /** Big day number + short month for the modern date tile. */
  day: string;
  month: string;
  weekday?: string;
  year?: string;
  venue: string;
  dress: string;
  sender: string;
  phone: string;
  shortCode: string;
  /** "Double" / "Single" card type (2 or 1 guests) shown under the code; empty for family cards. */
  seatLabel?: string;
  /** SVG path of the QR (null on a contribution card). */
  qrPath: string | null;
  qrDim: number;
  palette: Palette;
  /** Optional safe CSS gradient for the cover (modern) / accents. */
  cover: string;
  domain: string;
  /** Organiser's own text (script / botanical); already filled-in, may be empty. */
  title: string;
  message: string;
  footer: string;
  /** The organiser's own text only, with no built-in line standing in for it. */
  ownTitle?: string;
  ownMessage?: string;
  ownFooter?: string;
  /** Custom card paper background (solid, gradient, or photo) for any template. */
  background?: CustomCardBackground;
  /** Separate colour overrides for names, ornaments, secondary accents, and frame lines. */
  colors?: CardTemplateColors;
  /** Free drag-and-drop customization: custom background, frame, elements & fonts. */
  custom?: CustomCardDesign;
}

export { CARD_IMAGE_WIDTH, CARD_IMAGE_HEIGHT } from './size';

// Used when the fonts in `assets/card-fonts` are present (fonts.ts); satori falls back otherwise.
const SERIF = '"Playfair Display", Georgia, serif';
const SANS = '"DM Sans", sans-serif';

function copy(m: CardImageModel) {
  const sw = m.locale === 'sw';
  return {
    contribLabel: sw ? 'Ombi la mchango kwa' : 'A contribution request for',
    venue: sw ? 'Mahali' : 'Venue',
    when: sw ? 'Lini' : 'When',
    dress: sw ? 'Mavazi' : 'Dress code',
    from: sw ? 'Kutoka' : 'From',
    code: sw ? 'Namba ya mgeni' : 'Guest number',
    gate: sw ? 'Onyesha QR hii au namba getini' : 'Show this QR or number at the gate',
    contribTitle: sw ? 'Mchango wako unathaminiwa' : 'Your support means a lot',
    contribBody: sw
      ? 'Fungua kiungo ulichotumiwa kuona namna ya kuchangia.'
      : 'Open the link you were sent to see how to contribute.',
    linkHint: sw
      ? 'Jibu mwaliko kupitia kiungo ulichotumiwa'
      : 'Reply through the link you were sent',
  };
}

/** Card type under the guest code: a small outlined tag, so the gate reads "Double" at a glance. */
export function SeatTag({
  m,
  color,
  start,
}: {
  m: CardImageModel;
  color: string;
  /** In a left-aligned column, keep the tag its own width instead of stretching. */
  start?: boolean;
}) {
  if (!m.seatLabel) return null;
  return (
    <div
      style={{
        display: 'flex',
        ...(start ? { alignSelf: 'flex-start' as const } : {}),
        marginTop: 6,
        padding: '2px 10px',
        border: `1.5px solid ${color}`,
        borderRadius: 999,
        fontFamily: '"DM Sans", sans-serif',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: 2,
        textTransform: 'uppercase',
        color,
      }}
    >
      {m.seatLabel}
    </div>
  );
}

function Qr({ m, size }: { m: CardImageModel; size: number }) {
  if (!m.qrPath) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${m.qrDim} ${m.qrDim}`}
      shapeRendering="crispEdges"
      style={{ backgroundColor: '#FFFFFF' }}
    >
      <path d={m.qrPath} fill="#000000" />
    </svg>
  );
}

function Names({
  m,
  size,
  color,
  amp,
}: {
  m: CardImageModel;
  size: number;
  color: string;
  amp: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        justifyContent: 'center',
        fontFamily: SERIF,
        fontSize: size,
        lineHeight: 1.05,
        color,
        textAlign: 'center',
      }}
    >
      <span>{m.partnerA}</span>
      {m.partnerB ? (
        <span style={{ color: amp, fontSize: size * 0.75, margin: `0 ${size * 0.25}px` }}>
          &amp;
        </span>
      ) : null}
      {m.partnerB ? <span>{m.partnerB}</span> : null}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Template 1 — Classic: an editorial printed-card look. Cream paper, a double hairline frame in the
 * event colour, everything centred, names large in serif, QR set into the foot of the card.
 * ---------------------------------------------------------------------------------------------- */
export function ClassicCard({ m }: { m: CardImageModel }) {
  const t = copy(m);
  const p = m.palette;
  const matColor = m.colors?.ornament || p.primary;
  const frameColor = m.colors?.frame || p.primary;
  const innerFrameColor = m.colors?.frame || p.pattern;
  const ornamentAccent = m.colors?.ornamentAccent || p.accent;
  const namesColor = m.colors?.names || p.ink;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        padding: 20,
        backgroundColor: matColor,
        ...(m.cover ? { backgroundImage: m.cover } : {}),
        fontFamily: SANS,
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          padding: 10,
          borderRadius: 6,
          position: 'relative',
          overflow: 'hidden',
          ...backgroundContainerStyle(m.background, p.surface),
        }}
      >
        <CardBackgroundPhoto
          bg={m.background}
          defaultOverlayColor={p.surface}
          defaultOverlayOpacity={74}
        />
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: `1.5px solid ${frameColor}`,
            borderRadius: 4,
            padding: '34px 36px 22px',
            position: 'relative',
          }}
        >
          {/* inner hairline */}
          <div
            style={{
              position: 'absolute',
              top: 5,
              left: 5,
              right: 5,
              bottom: 5,
              border: `0.75px solid ${innerFrameColor}`,
              borderRadius: 2,
              display: 'flex',
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                fontSize: 13,
                letterSpacing: 4,
                fontWeight: 700,
                color: ornamentAccent,
                textTransform: 'uppercase',
              }}
            >
              {m.eyebrow}
            </div>
            <div style={{ display: 'flex', marginTop: 18, justifyContent: 'center', width: 520 }}>
              <Names m={m} size={m.partnerB ? 50 : 58} color={namesColor} amp={ornamentAccent} />
            </div>
            {/* ornament */}
            <svg width="140" height="14" viewBox="0 0 140 14" style={{ marginTop: 16 }}>
              <path d="M0 7h56M84 7h56" stroke={ornamentAccent} strokeWidth="1" />
              <path d="m70 1 6 6-6 6-6-6z" fill="none" stroke={ornamentAccent} strokeWidth="1.2" />
              <circle cx="70" cy="7" r="1.6" fill={ornamentAccent} />
            </svg>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {m.isContribution ? (
              <div style={{ display: 'flex', fontSize: 13, color: p.muted }}>{t.contribLabel}</div>
            ) : null}
            <div
              style={{
                display: 'flex',
                fontFamily: SERIF,
                fontSize: 26,
                fontStyle: 'italic',
                color: p.ink,
                marginTop: 4,
                textAlign: 'center',
              }}
            >
              {m.guestName}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {m.dateLine ? (
              <div style={{ display: 'flex', fontSize: 19, fontWeight: 700, color: p.ink }}>
                {m.dateLine}
              </div>
            ) : null}
            {m.timeLine ? (
              <div style={{ display: 'flex', fontSize: 15, color: p.ink, marginTop: 2 }}>
                {m.timeLine}
              </div>
            ) : null}
            <div
              style={{
                display: 'flex',
                fontSize: 15,
                color: p.muted,
                marginTop: 6,
                textAlign: 'center',
                maxWidth: 480,
              }}
            >
              {m.venue}
            </div>
            {m.dress && !m.isContribution ? (
              <div style={{ display: 'flex', fontSize: 13, color: p.muted, marginTop: 4 }}>
                {`${t.dress}: ${m.dress}`}
              </div>
            ) : null}
          </div>

          {m.qrPath ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div
                style={{
                  display: 'flex',
                  padding: 8,
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${p.border}`,
                  borderRadius: 10,
                }}
              >
                <Qr m={m} size={150} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', fontSize: 11, letterSpacing: 2, color: p.muted }}>
                  {t.code.toUpperCase()}
                </div>
                <div
                  style={{
                    display: 'flex',
                    fontFamily: SANS,
                    fontSize: 30,
                    fontWeight: 800,
                    letterSpacing: 3,
                    color: p.ink,
                  }}
                >
                  {m.shortCode}
                </div>
                <SeatTag m={m} color={p.ink} start />
                <div
                  style={{
                    display: 'flex',
                    fontSize: 12,
                    color: p.muted,
                    maxWidth: 190,
                    marginTop: 4,
                  }}
                >
                  {t.gate}
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '18px 26px',
                borderRadius: 10,
                border: `1px solid ${p.border}`,
                backgroundColor: p.bg,
              }}
            >
              <div style={{ display: 'flex', fontFamily: SERIF, fontSize: 22, color: p.primary }}>
                {t.contribTitle}
              </div>
              <div style={{ display: 'flex', fontSize: 13, color: p.muted, marginTop: 6 }}>
                {t.contribBody}
              </div>
              <div
                style={{
                  display: 'flex',
                  fontFamily: SANS,
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: 2,
                  color: p.ink,
                  marginTop: 10,
                }}
              >
                {m.shortCode}
              </div>
              <SeatTag m={m} color={p.ink} />
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ display: 'flex', fontSize: 13, fontWeight: 700, color: p.ink }}>
              {`${t.from}: ${m.sender}${m.phone ? ` · ${m.phone}` : ''}`}
            </div>
            <div style={{ display: 'flex', fontSize: 11, color: p.muted, marginTop: 6 }}>
              {`${m.isContribution ? '' : `${t.linkHint} · `}${m.domain}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Template 2 — Modern: a bold colour block with left-aligned names and a calendar date tile on top,
 * a clean white sheet below with label/value rows and the QR as a ticket stub.
 * ---------------------------------------------------------------------------------------------- */
export function ModernCard({ m }: { m: CardImageModel }) {
  const t = copy(m);
  const p = m.palette;
  const blockColor = m.colors?.ornament || p.primary;
  const accentColor = m.colors?.ornamentAccent || p.accent;
  const namesColor = m.colors?.names || p.onPrimary;
  const lineColor = m.colors?.frame || p.border;
  const Row = ({ label, value }: { label: string; value: string }) => (
    <div style={{ display: 'flex', flexDirection: 'column', marginBottom: 14 }}>
      <div
        style={{ display: 'flex', fontSize: 11, letterSpacing: 2, fontWeight: 700, color: p.muted }}
      >
        {label.toUpperCase()}
      </div>
      <div style={{ display: 'flex', fontSize: 16, fontWeight: 600, color: p.ink, marginTop: 2 }}>
        {value}
      </div>
    </div>
  );
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: p.surface,
        fontFamily: SANS,
      }}
    >
      {/* colour block */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: 430,
          padding: '40px 44px 36px',
          backgroundColor: blockColor,
          ...(m.cover ? { backgroundImage: m.cover } : {}),
          color: p.onPrimary,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 13,
              letterSpacing: 4,
              fontWeight: 700,
              textTransform: 'uppercase',
              opacity: 0.9,
              maxWidth: 360,
            }}
          >
            {m.eyebrow}
          </div>
          {m.day ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                width: 84,
                borderRadius: 14,
                overflow: 'hidden',
                backgroundColor: p.surface,
                border: `1px solid ${lineColor}`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  width: '100%',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 800,
                  letterSpacing: 2,
                  padding: '4px 0',
                  backgroundColor: accentColor,
                  color: readableTextOn(accentColor),
                }}
              >
                {m.month.toUpperCase()}
              </div>
              <div
                style={{
                  display: 'flex',
                  fontSize: 38,
                  fontWeight: 800,
                  color: p.ink,
                  padding: '2px 0 6px',
                }}
              >
                {m.day}
              </div>
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontFamily: SERIF,
              lineHeight: 1.02,
              color: namesColor,
            }}
          >
            <div style={{ display: 'flex', fontSize: m.partnerB ? 56 : 64 }}>{m.partnerA}</div>
            {m.partnerB ? (
              <div style={{ display: 'flex', alignItems: 'baseline', fontSize: 56 }}>
                <span style={{ fontSize: 40, opacity: 0.75, marginRight: 14 }}>&amp;</span>
                <span>{m.partnerB}</span>
              </div>
            ) : null}
          </div>
          <div
            style={{
              display: 'flex',
              width: 64,
              height: 4,
              borderRadius: 2,
              backgroundColor: accentColor,
              marginTop: 22,
            }}
          />
        </div>
      </div>

      {/* lower sheet + footer */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          ...backgroundContainerStyle(m.background, p.surface),
        }}
      >
        <CardBackgroundPhoto
          bg={m.background}
          defaultOverlayColor={p.surface}
          defaultOverlayOpacity={76}
        />
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            padding: '30px 44px 0',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', marginBottom: 20 }}>
            {m.isContribution ? (
              <div style={{ display: 'flex', fontSize: 13, color: p.muted }}>{t.contribLabel}</div>
            ) : null}
            <div
              style={{ display: 'flex', fontSize: 26, fontWeight: 800, color: p.ink, marginTop: 2 }}
            >
              {m.guestName}
            </div>
          </div>

          <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: m.qrPath ? 300 : 552 }}>
              {m.dateLine ? (
                <Row
                  label={t.when}
                  value={`${m.dateLine}${m.timeLine ? ` · ${m.timeLine}` : ''}`}
                />
              ) : null}
              <Row label={t.venue} value={m.venue} />
              {m.dress && !m.isContribution ? <Row label={t.dress} value={m.dress} /> : null}
              {m.isContribution ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '14px 16px',
                    borderRadius: 12,
                    borderLeft: `4px solid ${accentColor}`,
                    backgroundColor: p.bg,
                  }}
                >
                  <div style={{ display: 'flex', fontSize: 18, fontWeight: 700, color: p.primary }}>
                    {t.contribTitle}
                  </div>
                  <div style={{ display: 'flex', fontSize: 13, color: p.muted, marginTop: 4 }}>
                    {t.contribBody}
                  </div>
                </div>
              ) : null}
            </div>

            {m.qrPath ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  alignSelf: 'flex-start',
                  padding: '14px 14px 12px',
                  borderRadius: 16,
                  border: `1.5px dashed ${lineColor}`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    padding: 6,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 10,
                  }}
                >
                  <Qr m={m} size={160} />
                </div>
                <div
                  style={{
                    display: 'flex',
                    fontFamily: SANS,
                    fontSize: 22,
                    fontWeight: 800,
                    letterSpacing: 2,
                    color: p.ink,
                    marginTop: 8,
                  }}
                >
                  {m.shortCode}
                </div>
                <SeatTag m={m} color={p.ink} />
                <div
                  style={{
                    display: 'flex',
                    fontSize: 10,
                    color: p.muted,
                    marginTop: 2,
                    maxWidth: 170,
                    textAlign: 'center',
                  }}
                >
                  {t.gate}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {!m.isContribution ? (
          <div
            style={{
              display: 'flex',
              padding: '0 44px 14px',
              fontSize: 12,
              color: p.muted,
              position: 'relative',
            }}
          >
            {t.linkHint}
          </div>
        ) : null}

        {/* footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 44px',
            borderTop: `1px solid ${lineColor}`,
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 13, fontWeight: 700, color: p.ink }}>
              {`${t.from}: ${m.sender}`}
            </div>
            {m.phone ? (
              <div style={{ display: 'flex', fontSize: 12, color: p.muted }}>{m.phone}</div>
            ) : null}
          </div>
          <div style={{ display: 'flex', fontSize: 12, fontWeight: 700, color: p.primary }}>
            {m.domain}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CardImage({ m }: { m: CardImageModel }) {
  switch (m.template) {
    case 'family-invite':
      return <FamilyInviteCard m={m} />;
    case 'modern':
      return <ModernCard m={m} />;
    case 'script':
      return <ScriptCard m={m} />;
    case 'botanical':
      return <BotanicalCard m={m} />;
    case 'floral-corner':
      return <FloralCornerCard m={m} />;
    case 'wildflower-arch':
      return <WildflowerArchCard m={m} />;
    case 'mandala-arch':
      return <MandalaArchCard m={m} />;
    case 'marigold-garland':
      return <MarigoldGarlandCard m={m} />;
    case 'baroque-cross':
      return <BaroqueCard m={m} crest="cross" />;
    case 'baroque-monogram':
      return <BaroqueCard m={m} crest="monogram" />;
    case 'custom':
      return <CustomCard m={m} />;
    default:
      return <ClassicCard m={m} />;
  }
}
