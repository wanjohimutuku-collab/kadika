import { inflateSync } from 'node:zlib';
import { describe, it, expect, vi } from 'vitest';
import type { NextRequest } from 'next/server';
import { CARD_TEMPLATES } from '@harusi/schemas/card-content';

vi.mock('server-only', () => ({}));

// The link preview and WhatsApp media both fetch `/api/card-image?token=…` with no `template` param:
// the event's saved template must decide the design, never the default.
let saved: string | undefined;
vi.mock('@/lib/server-card', () => ({
  previewCardOnServer: async () => ({
    state: 'ok',
    cardKind: 'invitation',
    qrPayload: 'v1.test.KH-1234',
    guest: { displayName: 'Bibi Pendo', shortCode: 'KH-1234', language: 'en' },
    event: {
      partnerA: 'Asha',
      partnerB: 'Juma',
      coupleNames: 'Asha & Juma',
      eventKind: 'Harusi',
      dateStart: '2027-01-09T13:00:00Z',
      venueName: 'Ukumbi',
      country: 'TZ',
      themeId: 'emerald-gold',
      cardContent: saved ? { design: { template: saved } } : {},
    },
  }),
}));

const { GET } = await import('./route');
const png = async (url: string) =>
  Buffer.from(await (await GET(new Request(url) as unknown as NextRequest)).arrayBuffer());

/** Pixels of an 8-bit, non-interlaced RGBA PNG (what next/og writes). */
function decodePng(buf: Buffer) {
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  // Bit depth 8, colour type 6 (RGBA), no interlace.
  expect([buf[24], buf[25], buf[28]]).toEqual([8, 6, 0]);
  const idat: Buffer[] = [];
  for (let at = 8; at < buf.length; at += buf.readUInt32BE(at) + 12) {
    if (buf.toString('latin1', at + 4, at + 8) === 'IDAT')
      idat.push(buf.subarray(at + 8, at + 8 + buf.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const px = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? px[y * stride + x - 4]! : 0;
      const up = y > 0 ? px[(y - 1) * stride + x]! : 0;
      const upLeft = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4]! : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - upLeft)];
        predicted = a <= b && a <= c ? left : b <= c ? up : upLeft;
      }
      px[y * stride + x] = raw[y * (stride + 1) + 1 + x]! + predicted;
    }
  }
  return { width, height, at: (x: number, y: number, c: number) => px[y * stride + x * 4 + c]! };
}

describe('/api/card-image by token', () => {
  it("renders the event's saved template, not the default", async () => {
    const byToken = 'http://localhost/api/card-image?token=t&locale=en';
    const forced = (t: string) => `${byToken}&template=${t}`;
    saved = undefined;
    const dflt = await png(byToken);
    expect(dflt.equals(await png(forced('classic')))).toBe(true);
    for (const t of [
      'modern',
      'script',
      'botanical',
      'floral-corner',
      'wildflower-arch',
      'mandala-arch',
      'marigold-garland',
      'baroque-cross',
      'baroque-monogram',
    ]) {
      saved = t;
      const chosen = await png(byToken);
      expect(chosen.equals(await png(forced(t))), t).toBe(true);
      expect(chosen.equals(dflt), t).toBe(false);
    }
  }, 60_000);

  it('recolours every template when custom palette overrides are supplied', async () => {
    const base = 'http://localhost/api/card-image?preview=1&locale=en&partnerA=Asha&partnerB=Juma';
    const customPalette = encodeURIComponent(
      JSON.stringify({
        primary: '#7A1F3D',
        accent: '#1F3A5F',
        pattern: '#9D174D',
        surface: '#FFF5F7',
        bg: '#FCEEF2',
        ink: '#26141B',
        muted: '#694D56',
      }),
    );
    const darkPalette = encodeURIComponent(
      JSON.stringify({
        primary: '#E5C158',
        onPrimary: '#0E1B2E',
        accent: '#D4AF37',
        pattern: '#A68938',
        bg: '#081120',
        surface: '#0E1B2E',
        ink: '#FAF7F0',
        muted: '#B8C5D6',
        border: '#253752',
      }),
    );

    for (const t of [
      'classic',
      'modern',
      'script',
      'botanical',
      'floral-corner',
      'wildflower-arch',
      'mandala-arch',
      'marigold-garland',
      'baroque-cross',
      'baroque-monogram',
    ]) {
      const defPng = await png(`${base}&template=${t}`);
      const recoloredPng = await png(`${base}&template=${t}&palette=${customPalette}`);
      const darkPng = await png(`${base}&template=${t}&palette=${darkPalette}`);

      expect(defPng.byteLength, `${t} default`).toBeGreaterThan(5000);
      expect(recoloredPng.byteLength, `${t} recolored`).toBeGreaterThan(5000);
      expect(darkPng.byteLength, `${t} dark`).toBeGreaterThan(5000);
      expect(recoloredPng.equals(defPng), `${t} should change with custom palette`).toBe(false);
      expect(darkPng.equals(defPng), `${t} should change with dark palette`).toBe(false);
    }
  }, 90_000);

  it('applies custom gradient, photo background, and separate ornament colours to templates', async () => {
    const base = 'http://localhost/api/card-image?preview=1&locale=en&partnerA=Asha&partnerB=Juma';
    const grad = encodeURIComponent(
      JSON.stringify({
        type: 'gradient',
        gradient: 'linear-gradient(145deg, #FFF6F8 0%, #F8DDE5 100%)',
      }),
    );
    const sepColors = encodeURIComponent(
      JSON.stringify({
        names: '#7A1F3D',
        ornament: '#0F5C4D',
        ornamentAccent: '#D4AF37',
        frame: '#581C87',
      }),
    );

    for (const t of ['classic', 'modern', 'script', 'botanical', 'mandala-arch']) {
      const defPng = await png(`${base}&template=${t}`);
      const gradPng = await png(`${base}&template=${t}&bg=${grad}&colors=${sepColors}`);
      expect(gradPng.byteLength, `${t} gradient+colors`).toBeGreaterThan(5000);
      expect(gradPng.equals(defPng), `${t} gradient+colors should differ from default`).toBe(false);
    }

    const tinyPngDataUri =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const res = await (
      await import('./route')
    ).POST(
      new Request(`${base}&template=floral-corner`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          background: {
            type: 'image',
            imageUrl: tinyPngDataUri,
            overlayColor: '#FAF7F2',
            overlayOpacity: 40,
          },
          colors: { names: '#7A1F3D', ornamentAccent: '#0F5C4D' },
        }),
      }) as unknown as NextRequest,
    );
    expect(res.status).toBe(200);
    const photoPng = Buffer.from(await res.arrayBuffer());
    expect(photoPng.byteLength).toBeGreaterThan(5000);
    expect(photoPng.equals(await png(`${base}&template=floral-corner`))).toBe(false);
  }, 90_000);

  it('renders half-size thumbnails (?thumb=1) at 320x470 and handles 10 concurrent GETs', async () => {
    const base = 'http://localhost/api/card-image?preview=1&locale=en&partnerA=Asha&partnerB=Juma';
    const thumbRes = await GET(
      new Request(`${base}&template=classic&thumb=1`) as unknown as NextRequest,
    );
    expect(thumbRes.status).toBe(200);
    const thumbBuf = Buffer.from(await thumbRes.arrayBuffer());
    expect(thumbBuf.byteLength).toBeGreaterThan(2000);
    // PNG IHDR width/height live at byte offsets 16 and 20 (big-endian uint32).
    expect(thumbBuf.readUInt32BE(16)).toBe(320);
    expect(thumbBuf.readUInt32BE(20)).toBe(470);

    const templates = [
      'classic',
      'modern',
      'script',
      'botanical',
      'floral-corner',
      'wildflower-arch',
      'mandala-arch',
      'marigold-garland',
      'baroque-cross',
      'baroque-monogram',
      'classic',
      'modern',
    ];
    const responses = await Promise.all(
      templates.map((t, i) =>
        GET(
          new Request(
            `${base}&template=${t}&thumb=1&code=KH-${1000 + i}`,
          ) as unknown as NextRequest,
        ),
      ),
    );
    for (const res of responses) {
      expect(res.status).toBe(200);
      const buf = Buffer.from(await res.arrayBuffer());
      expect(buf.byteLength).toBeGreaterThan(2000);
    }
  }, 90_000);

  it.each(CARD_TEMPLATES)(
    'thumbnail shows the whole %s card, to the right and bottom edges',
    async (template) => {
      const url = `http://localhost/api/card-image?preview=1&partnerA=Asha&partnerB=Juma&eventKind=harusi&template=${template}`;
      const full = decodePng(await png(url));
      const thumb = decodePng(await png(`${url}&thumb=1`));
      expect([thumb.width, thumb.height]).toEqual([320, 470]);
      expect([full.width, full.height]).toEqual([640, 940]);

      // Each quarter of the thumbnail must match the same quarter of the full card, halved.
      for (const [name, x0, y0] of [
        ['top left', 0, 0],
        ['top right', 160, 0],
        ['bottom left', 0, 235],
        ['bottom right', 160, 235],
      ] as const) {
        let diff = 0;
        let min = 255;
        let max = 0;
        for (let y = y0; y < y0 + 235; y++) {
          for (let x = x0; x < x0 + 160; x++) {
            for (let c = 0; c < 3; c++) {
              const [fx, fy] = [x * 2, y * 2];
              const halved =
                (full.at(fx, fy, c) +
                  full.at(fx + 1, fy, c) +
                  full.at(fx, fy + 1, c) +
                  full.at(fx + 1, fy + 1, c)) /
                4;
              const v = thumb.at(x, y, c);
              diff += Math.abs(v - halved);
              min = Math.min(min, v);
              max = Math.max(max, v);
            }
          }
        }
        expect(max - min, `${name} is not blank`).toBeGreaterThan(50);
        expect(diff / (235 * 160 * 3), `${name} matches the full card`).toBeLessThan(1);
      }
    },
    30_000,
  );
});
