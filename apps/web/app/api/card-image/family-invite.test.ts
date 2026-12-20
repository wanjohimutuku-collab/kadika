import { describe, expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';

vi.mock('server-only', () => ({}));
const { GET, POST } = await import('./route');

const base =
  'http://localhost/api/card-image?preview=1&template=family-invite&partnerA=Asha&partnerB=Juma';
const png = async (query = '') => {
  const res = await GET(new Request(base + query) as unknown as NextRequest);
  expect(res.status).toBe(200);
  return Buffer.from(await res.arrayBuffer());
};

describe('/api/card-image family-invite', () => {
  it('draws its own design and reacts to dress code, seats, palette and card kind', async () => {
    const dflt = await png();
    expect(dflt.byteLength).toBeGreaterThan(5000);
    const palette = encodeURIComponent(JSON.stringify({ primary: '#7A1F3D', accent: '#1F3A5F' }));
    for (const q of [
      '&template=classic',
      '&dress=Nyeusi%20na%20dhahabu',
      '&seats=2',
      `&palette=${palette}`,
      '&kind=contribution',
    ]) {
      const url = q.startsWith('&template') ? base.replace('family-invite', 'classic') : base + q;
      const res = await GET(new Request(url) as unknown as NextRequest);
      expect(Buffer.from(await res.arrayBuffer()).equals(dflt), q).toBe(false);
    }
  }, 60_000);

  it('frames an uploaded photo', async () => {
    const imageUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const res = await POST(
      new Request(base, {
        method: 'POST',
        body: JSON.stringify({ background: { type: 'image', imageUrl } }),
      }) as unknown as NextRequest,
    );
    expect(res.status).toBe(200);
    expect(Buffer.from(await res.arrayBuffer()).equals(await png())).toBe(false);
  }, 60_000);
});
