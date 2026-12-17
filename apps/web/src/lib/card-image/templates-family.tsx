/*
 * Family Invitation card image (see family-art.ts for the artwork and why it is laid out this way).
 */
import { SeatTag, type CardImageModel } from './templates';
import { backgroundContainerStyle, hasCustomBackground } from './background';
import { safeImageSrc } from './custom-layout';
import { svgDataUri } from './baroque-art';
import { familyArtSvg, familyTones } from './family-art';
import { dressColors } from './dress-colors';

const SCRIPT = '"Mrs Saint Delafield", "Playfair Display", serif';
const SERIF = '"Playfair Display", Georgia, serif';
const SANS = '"DM Sans", sans-serif';

const namesSize = (longest: number) => (longest > 24 ? 32 : longest > 17 ? 38 : 46);

export function FamilyInviteCard({ m }: { m: CardImageModel }) {
  const t = familyTones(m.palette, m.colors);
  const sw = m.locale === 'sw';
  // A photo background is the hosts' portrait on this card: framed beside the QR, not behind the text.
  const photo = m.background?.type === 'image' ? safeImageSrc(m.background.imageUrl) : null;
  const ownPaper = !photo && (hasCustomBackground(m.background) || m.background?.type === 'color');
  const names = m.partnerB ? `${m.partnerA} & ${m.partnerB}` : m.partnerA;
  const oneLine = names.length <= 22 || !m.partnerB;
  // Long names or a message: closer spacing and a slightly smaller QR keep every line apart.
  const tight = !oneLine || (m.ownMessage ?? '').length > 60 || m.guestName.length > 26;
  const swatches = dressColors(m.dress);
  const message = (m.ownMessage ?? '').split(/\n+/).filter(Boolean).slice(0, 2).join(' ');

  const c = sw
    ? {
        heading: m.isContribution ? 'Kadi ya Mchango' : 'Kadi ya Mwaliko',
        from: m.isContribution ? 'Ombi kutoka kwa' : 'Mwaliko kutoka kwa',
        line: m.isContribution
          ? 'Kwa heshima tunaomba mchango wako'
          : 'Kwa heshima na furaha tunakualika',
        dress: 'Mavazi',
        contact: 'Mawasiliano',
      }
    : {
        heading: m.isContribution ? 'Contribution Card' : 'Invitation',
        from: m.isContribution ? 'A request from' : 'An invitation from',
        line: m.isContribution ? 'We kindly ask for your support' : 'With joy and honour we invite',
        dress: 'Dress code',
        contact: 'Contact',
      };

  const row = (extra: Record<string, unknown> = {}) => ({
    display: 'flex',
    justifyContent: 'center',
    textAlign: 'center' as const,
    ...extra,
  });
  const label = (extra: Record<string, unknown> = {}) =>
    row({
      fontSize: 14,
      letterSpacing: 2,
      textTransform: 'uppercase',
      color: t.muted,
      ...extra,
    });
  const rule = { display: 'flex', width: 118, height: 2, backgroundColor: t.gold };
  const datePart = (v: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9 }}>
      <div style={rule} />
      <div style={row({ fontSize: 18, fontWeight: 700, letterSpacing: 3, color: t.ink })}>
        {v.toUpperCase()}
      </div>
      <div style={rule} />
    </div>
  );

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: SANS,
        padding: '58px 60px 52px',
        ...backgroundContainerStyle(ownPaper ? m.background : undefined, t.paper),
      }}
    >
      <img
        src={svgDataUri(familyArtSvg(t, { paper: !ownPaper }))}
        width={640}
        height={940}
        style={{ position: 'absolute', top: 0, left: 0 }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={row({ fontFamily: SCRIPT, fontSize: 54, lineHeight: 1.25, color: t.names })}>
          {c.heading}
        </div>
        {m.sender ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginTop: tight ? 12 : 24,
            }}
          >
            <div style={label()}>{c.from}</div>
            <div
              style={row({
                fontSize: 18,
                fontWeight: 700,
                color: t.ink,
                marginTop: 5,
                maxWidth: 370,
                lineHeight: 1.3,
              })}
            >
              {m.sender}
            </div>
          </div>
        ) : null}
        <div style={label({ marginTop: tight ? 14 : 22, maxWidth: 440 })}>
          {m.ownTitle || c.line}
        </div>
        <div
          style={row({
            fontSize: m.guestName.length > 26 ? 22 : 27,
            fontWeight: 700,
            color: t.ink,
            marginTop: 8,
            padding: '0 22px 8px',
            borderBottom: `1.5px solid ${t.gold}`,
            maxWidth: 470,
          })}
        >
          {m.guestName}
        </div>
        <div style={label({ marginTop: tight ? 14 : 22 })}>{m.eyebrow}</div>
        <div
          style={row({
            flexDirection: 'column',
            alignItems: 'center',
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: namesSize(
              oneLine ? names.length : Math.max(m.partnerA.length, (m.partnerB ?? '').length),
            ),
            lineHeight: 1.18,
            color: t.names,
            marginTop: 6,
            maxWidth: 500,
          })}
        >
          {oneLine ? (
            <span>{names}</span>
          ) : (
            [m.partnerA, `& ${m.partnerB}`].map((n) => <span key={n}>{n}</span>)
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {m.day ? (
          // A div, not a fragment: satori lays a fragment's children out as a row.
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={row({ fontSize: 17, fontWeight: 700, letterSpacing: 3, color: t.ink })}>
              {(m.weekday ?? '').toUpperCase()}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 4 }}>
              {datePart(m.month)}
              <div
                style={row({ fontFamily: SERIF, fontWeight: 700, fontSize: 58, color: t.names })}
              >
                {m.day}
              </div>
              {datePart(m.year ?? '')}
            </div>
          </div>
        ) : null}
        {m.timeLine ? (
          <div style={row({ fontSize: 18, fontWeight: 700, color: t.ink, marginTop: 8 })}>
            {m.timeLine}
          </div>
        ) : null}
        {m.venue ? (
          <div style={row({ fontSize: 19, color: t.ink, marginTop: 5, maxWidth: 480 })}>
            {m.venue}
          </div>
        ) : null}
        {message ? (
          <div
            style={row({
              fontSize: 15,
              lineHeight: 1.35,
              color: t.muted,
              marginTop: 10,
              maxWidth: 460,
            })}
          >
            {message.length > 150 ? `${message.slice(0, 149).trimEnd()}…` : message}
          </div>
        ) : null}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
        {photo ? (
          <img
            src={photo}
            width={176}
            height={208}
            style={{
              width: 176,
              height: 208,
              objectFit: 'cover',
              borderRadius: 88,
              border: `4px solid ${t.gold}`,
            }}
          />
        ) : null}
        {m.dress || m.phone || m.ownFooter ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              maxWidth: photo ? 140 : 220,
            }}
          >
            {m.dress ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={label({ fontSize: 13 })}>{c.dress}</div>
                {swatches.length ? (
                  <div style={{ display: 'flex', gap: 5, marginTop: 7 }}>
                    {swatches.map((hex) => (
                      <div
                        key={hex}
                        style={{
                          display: 'flex',
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: hex,
                          border: `1px solid ${t.gold}`,
                        }}
                      />
                    ))}
                  </div>
                ) : null}
                <div style={row({ fontSize: 15, fontWeight: 700, color: t.ink, marginTop: 5 })}>
                  {m.dress}
                </div>
              </div>
            ) : null}
            {m.phone ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={label({ fontSize: 13 })}>{c.contact}</div>
                <div style={row({ fontSize: 15, fontWeight: 700, color: t.ink, marginTop: 4 })}>
                  {m.phone}
                </div>
              </div>
            ) : null}
            {m.ownFooter ? (
              <div style={row({ fontSize: 14, lineHeight: 1.3, color: t.ink })}>{m.ownFooter}</div>
            ) : null}
          </div>
        ) : null}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '10px 12px',
            backgroundColor: '#FFFFFF',
            border: `2px solid ${t.gold}`,
            borderRadius: 10,
          }}
        >
          {m.qrPath ? (
            <svg
              width={tight ? 112 : 132}
              height={tight ? 112 : 132}
              viewBox={`0 0 ${m.qrDim} ${m.qrDim}`}
              shapeRendering="crispEdges"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              <path d={m.qrPath} fill="#000000" />
            </svg>
          ) : null}
          <div style={row({ fontSize: 17, fontWeight: 700, letterSpacing: 2, color: '#1C1917' })}>
            {m.shortCode}
          </div>
          <SeatTag m={m} color="#1C1917" />
        </div>
      </div>
    </div>
  );
}
