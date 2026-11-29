import { isDarkHex, mixHex, type Palette } from '@harusi/ui-tokens/palette';
import { SeatTag, type CardImageModel } from './templates';

/**
 * The two text-led card-image templates (ADR 058): `script` (minimal white card, signature-script
 * names, small capitals left-aligned, QR in the corner) and `botanical` (cream card with drawn
 * leaf-and-flower garlands, centred text, QR in the middle). Both print the organiser's own
 * title / message / footer text. No buttons, like every card image.
 */

const SCRIPT = '"Mrs Saint Delafield", "Playfair Display", serif';
const SERIF = '"Playfair Display", Georgia, serif';
const SANS = '"DM Sans", sans-serif';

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

const invitedLabel = (m: CardImageModel) =>
  m.locale === 'sw'
    ? m.isContribution
      ? 'Ombi la mchango kwa'
      : 'Mwaliko maalum kwa'
    : m.isContribution
      ? 'A contribution request for'
      : 'A special invitation for';

const fromLine = (m: CardImageModel) =>
  `${m.locale === 'sw' ? 'Kutoka' : 'From'}: ${m.sender}${m.phone ? ` · ${m.phone}` : ''}`;

const lines = (text: string) =>
  text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

/* ------------------------------------------------------------------------------------------------
 * Script — white card, oversized handwritten names, everything else in small spaced capitals.
 * ---------------------------------------------------------------------------------------------- */
export function ScriptCard({ m }: { m: CardImageModel }) {
  const p = m.palette;
  const ink = p.ink;
  const soft = p.muted;
  const caps = {
    display: 'flex',
    fontSize: 15,
    letterSpacing: 2.4,
    textTransform: 'uppercase' as const,
    color: ink,
    lineHeight: 1.45,
  };
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 56px 48px',
        backgroundColor: p.surface,
        fontFamily: SANS,
        position: 'relative',
      }}
    >
      {/* occasion + names */}
      <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: 30 }}>
        <div style={{ ...caps, fontSize: 12, color: p.accent, marginBottom: 30 }}>{m.eyebrow}</div>
        <div
          style={{
            display: 'flex',
            fontFamily: SCRIPT,
            fontSize: 132,
            lineHeight: 1,
            color: p.primary,
          }}
        >
          {m.partnerB ? `${m.partnerA} +` : m.partnerA}
        </div>
        {m.partnerB ? (
          <div
            style={{
              display: 'flex',
              fontFamily: SCRIPT,
              fontSize: 132,
              lineHeight: 1,
              color: p.primary,
              marginTop: -18,
              paddingLeft: 140,
            }}
          >
            {m.partnerB}
          </div>
        ) : null}
      </div>

      {/* words */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{ ...caps, fontSize: 12, color: soft }}
        >{`${invitedLabel(m)} ${m.guestName}`}</div>
        <div style={{ ...caps, marginTop: 14, maxWidth: 420 }}>{m.title}</div>
        <div
          style={{
            display: 'flex',
            width: 70,
            height: 1,
            backgroundColor: p.pattern,
            margin: '22px 0',
          }}
        />
        {m.dateLine ? <div style={{ ...caps, fontSize: 13 }}>{m.dateLine}</div> : null}
        {m.timeLine ? <div style={{ ...caps, fontSize: 13 }}>{m.timeLine}</div> : null}
        <div style={{ ...caps, fontSize: 13, marginTop: 18, maxWidth: 400 }}>{m.venue}</div>
        {lines(m.message).map((l, i) => (
          <div
            key={i}
            style={{ ...caps, fontSize: 12, color: soft, marginTop: i ? 2 : 14, maxWidth: 400 }}
          >
            {l}
          </div>
        ))}
      </div>

      {/* foot: script line + QR */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 380 }}>
          {m.footer ? (
            <div
              style={{
                display: 'flex',
                fontFamily: SCRIPT,
                fontSize: 40,
                color: p.primary,
                lineHeight: 1.1,
              }}
            >
              {m.footer}
            </div>
          ) : null}
          <div style={{ ...caps, fontSize: 10, color: soft, marginTop: 10 }}>{fromLine(m)}</div>
        </div>
        {m.qrPath ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                padding: 6,
                backgroundColor: '#FFFFFF',
                borderRadius: 6,
                border: `1px solid ${p.border}`,
              }}
            >
              <Qr m={m} size={96} />
            </div>
            <div style={{ ...caps, fontSize: 11, marginTop: 4, letterSpacing: 2 }}>
              {m.shortCode}
            </div>
            <SeatTag m={m} color={ink} />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ ...caps, fontSize: 12 }}>{m.shortCode}</div>
            <SeatTag m={m} color={ink} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Botanical — cream card, leaf-and-flower garland top and bottom, soft side curves, centred text.
 * The garland is drawn here (no image assets), so it stays sharp at any size.
 * ---------------------------------------------------------------------------------------------- */
interface BotanicalColors {
  leaf: string;
  leafDark: string;
  petal: string;
  petalEdge: string;
  heart: string;
}

function botanicalColors(p: Palette): BotanicalColors {
  const dark = isDarkHex(p.surface);
  return {
    leafDark: p.primary,
    leaf: mixHex(p.primary, dark ? '#FFFFFF' : p.surface, 0.28),
    petal: mixHex(p.accent, '#FFFFFF', 0.22),
    petalEdge: p.accent,
    heart: mixHex(p.accent, '#000000', 0.22),
  };
}

function Flower({ cx, cy, r, c }: { cx: number; cy: number; r: number; c: BotanicalColors }) {
  return (
    <g>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse
          key={a}
          cx={cx}
          cy={cy - r * 0.55}
          rx={r * 0.32}
          ry={r * 0.58}
          fill={c.petal}
          stroke={c.petalEdge}
          strokeWidth="1"
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.2} fill={c.heart} />
    </g>
  );
}

/** Leaves along one side of a sprig; `dir` = 1 grows right, -1 left. */
function Sprig({ x, y, dir, c }: { x: number; y: number; dir: 1 | -1; c: BotanicalColors }) {
  const leaves = [
    { t: 30, a: -35, s: 1 },
    { t: 62, a: 25, s: 0.95 },
    { t: 96, a: -30, s: 0.9 },
    { t: 128, a: 22, s: 0.8 },
    { t: 158, a: -25, s: 0.7 },
  ];
  return (
    <g>
      <path
        d={`M${x} ${y} C ${x + dir * 60} ${y - 18}, ${x + dir * 120} ${y + 14}, ${x + dir * 190} ${y - 4}`}
        stroke={c.leafDark}
        strokeWidth="2"
        fill="none"
      />
      {leaves.map((l, i) => {
        const lx = x + dir * l.t;
        const ly = y - 4 + (i % 2 ? 6 : -8);
        return (
          <ellipse
            key={i}
            cx={lx}
            cy={ly}
            rx={22 * l.s}
            ry={9 * l.s}
            fill={i % 2 ? c.leaf : c.leafDark}
            transform={`rotate(${dir * l.a} ${lx} ${ly})`}
          />
        );
      })}
      {Flower({ cx: x + dir * 178, cy: y - 18, r: 12, c })}
    </g>
  );
}

function Garland({ flip, c }: { flip?: boolean; c: BotanicalColors }) {
  return (
    <svg
      width="520"
      height="96"
      viewBox="0 0 520 96"
      style={flip ? { transform: 'rotate(180deg)' } : {}}
    >
      {Sprig({ x: 238, y: 52, dir: -1, c })}
      {Sprig({ x: 282, y: 52, dir: 1, c })}
      {Flower({ cx: 260, cy: 46, r: 30, c })}
    </svg>
  );
}

export function BotanicalCard({ m }: { m: CardImageModel }) {
  const p = m.palette;
  const ink = p.ink;
  const dark = isDarkHex(p.surface);
  const c = botanicalColors(p);
  const curveFill = mixHex(p.surface, p.pattern, dark ? 0.18 : 0.14);
  const curveStroke = mixHex(p.surface, p.pattern, dark ? 0.36 : 0.3);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        backgroundColor: p.surface,
        fontFamily: SANS,
      }}
    >
      {/* soft side curves */}
      <svg
        width="640"
        height="940"
        viewBox="0 0 640 940"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path d="M0 120 C 70 260, 10 420, 60 560 S 30 820, 0 900 Z" fill={curveFill} />
        <path d="M640 80 C 560 240, 630 400, 585 560 S 620 800, 640 880 Z" fill={curveFill} />
        <path
          d="M0 160 C 40 300, 0 440, 30 580"
          stroke={curveStroke}
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M640 120 C 600 280, 640 420, 610 560"
          stroke={curveStroke}
          strokeWidth="2"
          fill="none"
        />
      </svg>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '22px 64px 22px',
          position: 'relative',
        }}
      >
        <Garland c={c} />

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          {/* 1. who this card is for */}
          <div style={{ display: 'flex', fontSize: 14, color: p.muted }}>{invitedLabel(m)}</div>
          <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, color: ink, marginTop: 2 }}>
            {m.guestName}
          </div>
          <div
            style={{
              display: 'flex',
              width: 56,
              height: 1,
              backgroundColor: p.border,
              margin: '18px 0',
            }}
          />
          {/* 2. the occasion and whose it is */}
          <div
            style={{
              display: 'flex',
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: p.primary,
            }}
          >
            {m.eyebrow}
          </div>
          <div
            style={{
              display: 'flex',
              fontFamily: SERIF,
              fontWeight: 700,
              fontSize: m.partnerB ? 40 : 46,
              color: ink,
              marginTop: 8,
              textAlign: 'center',
            }}
          >
            {m.partnerB ? `${m.partnerA} & ${m.partnerB}` : m.partnerA}
          </div>
          {/* 3. the invitation itself */}
          {m.title ? (
            <div
              style={{
                display: 'flex',
                fontSize: 19,
                lineHeight: 1.4,
                color: ink,
                marginTop: 12,
                maxWidth: 470,
                textAlign: 'center',
                justifyContent: 'center',
              }}
            >
              {m.title}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          {m.dateLine ? (
            <div style={{ display: 'flex', fontSize: 18, fontWeight: 700, color: ink }}>
              {`${m.dateLine}${m.timeLine ? ` · ${m.timeLine}` : ''}`}
            </div>
          ) : null}
          <div style={{ display: 'flex', fontSize: 16, color: ink, marginTop: 4 }}>{m.venue}</div>
          {lines(m.message).map((l, i) => (
            <div
              key={i}
              style={{ display: 'flex', fontSize: 16, color: ink, marginTop: i ? 2 : 14 }}
            >
              {l}
            </div>
          ))}
          {/* 4. who is inviting */}
          <div style={{ display: 'flex', fontSize: 14, color: p.muted, marginTop: 14 }}>
            {fromLine(m)}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {m.qrPath ? (
            <div
              style={{
                display: 'flex',
                padding: 10,
                backgroundColor: '#FFFFFF',
                borderRadius: 6,
                border: `1px solid ${p.border}`,
              }}
            >
              <Qr m={m} size={140} />
            </div>
          ) : null}
          <div
            style={{
              display: 'flex',
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: 3,
              color: ink,
              marginTop: 8,
            }}
          >
            {m.shortCode}
          </div>
          <SeatTag m={m} color={ink} />
          <div style={{ display: 'flex', fontSize: 12, color: p.muted, marginTop: 4 }}>
            {m.footer || m.domain}
          </div>
        </div>

        <Garland flip c={c} />
      </div>
    </div>
  );
}
