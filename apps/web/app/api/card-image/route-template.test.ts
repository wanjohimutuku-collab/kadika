import { describe, it, expect, vi } from 'vitest';
import type { NextRequest } from 'next/server';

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
});
