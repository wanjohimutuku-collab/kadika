import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { allSitemapEntries, renderIndex, renderUrlset, sitemapEntries } = await import('./sitemap');
const { editionTargets } = await import('./site-nav');
const { routeSlugRedirect } = await import('@/content');

const PRIVATE = /\/(k|c|s|login|app|ops|dev)(\/|$)/;

describe('sitemaps', () => {
  it('serves a unified flat urlset with canonical root URL and all 4 editions', () => {
    const entries = allSitemapEntries();
    const xml = renderUrlset(entries);
    expect(entries).toHaveLength(95);
    expect(new Set(entries.map((e) => e.loc)).size).toBe(entries.length);
    expect(xml).toContain('<urlset ');
    expect(xml).not.toContain('<sitemapindex');
    expect(xml).toContain('<loc>https://kadisasa.com/</loc>');
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="en-TZ" href="https://kadisasa.com/"/>',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="sw-TZ" href="https://kadisasa.com/sw"/>',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="en-KE" href="https://kadisasa.com/ke"/>',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="en-UG" href="https://kadisasa.com/ug"/>',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://kadisasa.com/"/>',
    );
    for (const e of entries) {
      expect(new URL(e.loc).pathname, e.loc).not.toMatch(PRIVATE);
    }
  });

  it('indexes one child sitemap per edition with its latest lastmod date', () => {
    const xml = renderIndex();
    const latest = { sw: '2026-12-22', en: '2026-12-22', ke: '2026-12-22', ug: '2026-12-22' };
    for (const e of ['sw', 'en', 'ke', 'ug'] as const) {
      expect(xml).toContain(
        `<loc>https://kadisasa.com/sitemaps/${e}.xml</loc><lastmod>${latest[e]}</lastmod>`,
      );
    }
  });

  it('gives core and refreshed company pages explicit 2026-11-26 lastmod dates', () => {
    const en = sitemapEntries('en');
    const sw = sitemapEntries('sw');
    expect(en.find((e) => new URL(e.loc).pathname === '/')?.lastmod).toBe('2026-12-22');
    for (const path of ['/bei', '/programu', '/about']) {
      const hit = en.find((e) => new URL(e.loc).pathname === path);
      expect(hit?.lastmod, path).toBe('2026-11-26');
    }
    const swAbout = sw.find((e) => new URL(e.loc).pathname === '/sw/kuhusu');
    expect(swAbout?.lastmod).toBe('2026-11-26');
  });

  it('lists no URL or alternate that triggers a slug redirect', () => {
    for (const ed of ['sw', 'en', 'ke', 'ug'] as const) {
      for (const e of sitemapEntries(ed)) {
        const path = new URL(e.loc).pathname;
        expect(routeSlugRedirect(path), path).toBeNull();
        for (const [lang, href] of Object.entries(e.alternates)) {
          const altPath = new URL(href).pathname;
          expect(routeSlugRedirect(altPath), `${ed}:${path} alt ${lang}=${altPath}`).toBeNull();
        }
      }
    }
  });

  it('lists each edition in its own language and leaves private surfaces out', () => {
    const sw = sitemapEntries('sw');
    const en = sitemapEntries('en');
    const ke = sitemapEntries('ke');
    const ug = sitemapEntries('ug');
    expect(sw.length).toBe(en.length);
    expect(sw.every((e) => new URL(e.loc).pathname.startsWith('/sw'))).toBe(true);
    expect(en.every((e) => !new URL(e.loc).pathname.startsWith('/sw'))).toBe(true);
    expect(ke.every((e) => new URL(e.loc).pathname.startsWith('/ke'))).toBe(true);
    expect(ug.every((e) => new URL(e.loc).pathname.startsWith('/ug'))).toBe(true);
    for (const e of [...sw, ...en, ...ke, ...ug])
      expect(new URL(e.loc).pathname, e.loc).not.toMatch(PRIVATE);
  });

  it('pairs the market homes, and never offers Swahili for a Kenya or Uganda page', () => {
    const home = sitemapEntries('ke').find((e) => new URL(e.loc).pathname === '/ke')!;
    const ugHome = sitemapEntries('ug').find((e) => new URL(e.loc).pathname === '/ug')!;
    expect(home.alternates['x-default']).toBeDefined();
    expect(ugHome.alternates['en-UG']).toBeDefined();
    for (const e of sitemapEntries('ke')) expect(e.alternates).not.toHaveProperty('sw-KE');
    for (const e of sitemapEntries('ug')) expect(e.alternates).not.toHaveProperty('sw-UG');
  });
});

describe('locale switch targets', () => {
  it('links the same page in each edition, or the other market home', () => {
    expect(editionTargets('/', 'en')).toEqual({ sw: '/sw', en: '/', ke: '/ke', ug: '/ug' });
    expect(editionTargets('/bei', 'en')).toEqual({
      sw: '/sw/bei',
      en: '/bei',
      ke: '/ke',
      ug: '/ug',
    });
    expect(editionTargets('/ug', 'en')).toEqual({ sw: '/sw', en: '/', ke: '/ke', ug: '/ug' });
    expect(editionTargets('/wedding-contributions', 'en').ke).toBe(
      '/ke/wedding-contributions-guide',
    );
    expect(editionTargets('/ke/wedding-contributions-guide', 'en')).toMatchObject({
      sw: '/sw/michango-ya-harusi',
      en: '/wedding-contributions',
    });
    expect(editionTargets('/ke/pricing-not-built', 'en').en).toBe('/');
    expect(editionTargets('/ke/privacy', 'en').en).toBe('/privacy');
    expect(editionTargets('/ke/privacy', 'en').sw).toBe('/sw/privacy');
  });
});
