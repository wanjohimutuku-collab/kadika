/*
 * Baroque Cross / Baroque Seal card images (see baroque-art.ts for the artwork and palette mapping).
 */
import { mixHex } from '@harusi/ui-tokens/palette';
import { SeatTag, type CardImageModel } from './templates';
import { backgroundContainerStyle, CardBackgroundPhoto, hasCustomBackground } from './background';
import {
  baroqueArtSvg,
  baroqueTones,
  sealShapeSvg,
  svgDataUri,
  type BaroqueCrest,
  type BaroqueTones,
} from './baroque-art';

const SCRIPT = '"Mrs Saint Delafield", "Playfair Display", serif';
const SERIF = '"Playfair Display", Georgia, serif';
const SANS = '"DM Sans", sans-serif';

const lines = (text: string) =>
  text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

const initial = (name: string) => name.trim().charAt(0).toUpperCase();

/* ---------------------------------------------------------------------------------------------
 * Card
 * ------------------------------------------------------------------------------------------- */

function ClockIcon({ color }: { color: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="13" r="8" stroke={color} strokeWidth="2" />
      <path d="M12 9 L12 13 L15 15" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M4 6 L7 3 M20 6 L17 3" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Seal({ m, t }: { m: CardImageModel; t: BaroqueTones }) {
  const sw = m.locale === 'sw';
  const ink = mixHex(t.goldDeep, '#000000', 0.45);
  return (
    <div style={{ display: 'flex', position: 'relative', width: 120, height: 120 }}>
      <img
        src={svgDataUri(
          `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">${sealShapeSvg(t)}</svg>`,
        )}
        width={120}
        height={120}
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: 120,
          height: 120,
          transform: 'rotate(-16deg)',
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: 11,
          letterSpacing: 2,
          lineHeight: 1.25,
          color: ink,
        }}
      >
        <span>{sw ? 'KARIBU' : 'CORDIALLY'}</span>
        <span>{sw ? 'SANA' : 'INVITED'}</span>
      </div>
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

export function BaroqueCard({ m, crest }: { m: CardImageModel; crest: BaroqueCrest }) {
  const p = m.palette;
  const t = baroqueTones(p, m.colors);
  const sw = m.locale === 'sw';
  const msgLines = lines(m.message).slice(0, 2);
  const customBg = hasCustomBackground(m.background);
  const names = m.partnerB ? `${m.partnerA} & ${m.partnerB}` : m.partnerA;
  const namesSize = names.length > 26 ? 40 : names.length > 18 ? 48 : 58;
  const footer =
    m.footer ||
    (m.isContribution
      ? sw
        ? 'Mchango wako unathaminiwa sana.'
        : 'Your support means a lot.'
      : sw
        ? 'Uwepo wako ni wa thamani kwetu.'
        : 'Your presence would mean a lot.');
  const text = (extra: Record<string, unknown> = {}) => ({
    display: 'flex',
    justifyContent: 'center',
    textAlign: 'center' as const,
    maxWidth: 470,
    color: t.text,
    ...extra,
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        fontFamily: SANS,
        overflow: 'hidden',
        ...backgroundContainerStyle(m.background, t.velvet),
      }}
    >
      <CardBackgroundPhoto
        bg={m.background}
        defaultOverlayColor={t.velvet}
        defaultOverlayOpacity={70}
      />
      <img
        src={svgDataUri(baroqueArtSvg(t, crest, { velvet: !customBg }))}
        width={640}
        height={940}
        style={{ position: 'absolute', top: 0, left: 0 }}
      />

      {crest === 'monogram' ? (
        <div
          style={{
            position: 'absolute',
            top: 50,
            left: 268,
            width: 104,
            height: 104,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: SERIF,
            fontSize: m.partnerB ? 34 : 44,
            color: t.names,
          }}
        >
          {m.partnerB ? `${initial(m.partnerA)}&${initial(m.partnerB)}` : initial(m.partnerA)}
        </div>
      ) : null}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '214px 70px 0',
          position: 'relative',
          width: '100%',
        }}
      >
        <div style={text({ fontSize: 15, letterSpacing: 1.5 })}>
          {sw ? 'Mwaliko maalum kwa' : 'A special invitation for'}
        </div>
        <div
          style={text({
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: 2.5,
            textTransform: 'uppercase',
            marginTop: 8,
          })}
        >
          {m.guestName}
        </div>
        {m.sender ? (
          <div style={text({ fontSize: 15, letterSpacing: 1.5, marginTop: 8 })}>
            {`${sw ? 'Kutoka kwa' : 'From'} ${m.sender}`}
          </div>
        ) : null}

        {/* Dotted gold rule */}
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 24, width: 360 }}>
          <div
            style={{
              display: 'flex',
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: t.gold,
            }}
          />
          <div style={{ display: 'flex', flex: 1, height: 1.5, backgroundColor: t.gold }} />
          <div
            style={{
              display: 'flex',
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: t.gold,
            }}
          />
        </div>

        {m.title ? (
          <div style={text({ fontSize: 16, letterSpacing: 1.2, marginTop: 20, lineHeight: 1.35 })}>
            {m.title}
          </div>
        ) : (
          <div
            style={text({
              fontSize: 13,
              letterSpacing: 4,
              textTransform: 'uppercase',
              marginTop: 20,
            })}
          >
            {m.eyebrow}
          </div>
        )}

        <div
          style={text({
            fontFamily: SCRIPT,
            fontSize: namesSize,
            lineHeight: 1.1,
            marginTop: 14,
            color: t.names,
          })}
        >
          {names}
        </div>

        {m.dateLine ? (
          <div style={text({ fontSize: 16, fontWeight: 700, letterSpacing: 1.4, marginTop: 16 })}>
            {m.dateLine}
          </div>
        ) : null}
        {m.venue ? (
          <div style={text({ fontSize: 16, fontWeight: 700, letterSpacing: 1.2, marginTop: 13 })}>
            {m.venue}
          </div>
        ) : null}
        {m.timeLine ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 13 }}>
            <ClockIcon color={t.gold} />
            <div style={text({ fontSize: 16, fontWeight: 700, letterSpacing: 1.4 })}>
              {m.timeLine}
            </div>
          </div>
        ) : null}
        {msgLines.map((l, i) => (
          <div
            key={i}
            style={text({
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: 1.2,
              marginTop: i === 0 ? 16 : 6,
            })}
          >
            {l}
          </div>
        ))}
        <div style={text({ fontSize: 15, letterSpacing: 1.3, marginTop: 22 })}>{footer}</div>
      </div>

      {/* Guest QR where the printed card had its wax seal; the seal stays only on cards without a QR. */}
      <div
        style={{
          position: 'absolute',
          bottom: 28,
          left: 0,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {m.qrPath ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: 8,
              backgroundColor: '#FFFFFF',
              border: `3px solid ${t.gold}`,
              borderRadius: 10,
              boxShadow: `0 0 0 3px ${t.goldDeep}`,
            }}
          >
            <Qr m={m} size={120} />
            <div
              style={{
                display: 'flex',
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: 2,
                color: '#1C1917',
                marginTop: 4,
              }}
            >
              {m.shortCode}
            </div>
            <SeatTag m={m} color="#1C1917" />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <Seal m={m} t={t} />
            <div
              style={{
                display: 'flex',
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: 2,
                color: t.text,
              }}
            >
              {m.shortCode}
            </div>
            <SeatTag m={m} color={t.text} />
          </div>
        )}
      </div>
    </div>
  );
}
