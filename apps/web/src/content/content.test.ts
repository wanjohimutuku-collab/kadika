import { describe, expect, it } from 'vitest';
import { DEFAULT_PRICING } from '@harusi/schemas/billing';
import { homeCopy } from './home';
import { ALL_PAGES, counterpartOf, getPage, marketOf, pagePath, resolveRelated } from './index';

const words = (s: string) => s.trim().split(/\s+/).length;

describe('content pages', () => {
  it('has unique slugs per market, valid related links and counterparts', () => {
    const keys = ALL_PAGES.map((p) => `${marketOf(p)}:${p.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
    const enPaths = ALL_PAGES.map((p) => pagePath(p, 'en'));
    expect(new Set(enPaths).size).toBe(enPaths.length);
    const swPaths = ALL_PAGES.map((p) => pagePath(p, 'sw'));
    expect(new Set(swPaths).size).toBe(swPaths.length);
    for (const p of ALL_PAGES) {
      for (const r of p.related) expect(resolveRelated(p, r), `${p.slug} -> ${r}`).toBeDefined();
      if (p.counterpart) {
        const c = getPage(p.counterpart.slug, p.counterpart.market);
        expect(c, `${p.slug} counterpart`).toBeDefined();
        expect(marketOf(c!)).not.toBe(marketOf(p));
      }
    }
  });

  it.each(ALL_PAGES.map((p) => [pagePath(p, 'en'), p] as const))(
    '%s is complete in both languages',
    (_slug, p) => {
      for (const l of ['sw', 'en'] as const) {
        const t = p[l];
        expect(t.title.length, `${l} title`).toBeLessThanOrEqual(60);
        expect(t.description.length, `${l} description`).toBeGreaterThanOrEqual(80);
        expect(t.description.length, `${l} description`).toBeLessThanOrEqual(160);
        expect(words(t.answer), `${l} answer words`).toBeGreaterThanOrEqual(25);
        expect(words(t.answer), `${l} answer words`).toBeLessThanOrEqual(75);
        const ids = t.sections.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
      }
      expect(p.sw.sections.length).toBe(p.en.sections.length);
      expect(p.sw.faq?.length ?? 0).toBe(p.en.faq?.length ?? 0);
    },
  );

  it.each(['sw', 'en', 'ke', 'ug'] as const)('%s home title and description fit search', (e) => {
    const c = homeCopy(e, DEFAULT_PRICING, 'kadisasa.com');
    expect(c.title.length).toBeLessThanOrEqual(60);
    expect(c.description.length).toBeGreaterThanOrEqual(80);
    expect(c.description.length).toBeLessThanOrEqual(160);
  });

  it.each([
    ['sw', 'Kadi za mwaliko', 'Tanzania'],
    ['en', 'invitation cards', 'Tanzania'],
    ['ke', 'invitations', 'Kenya'],
    ['ug', 'e-cards', 'Uganda'],
  ] as const)('%s home headline names the product and the country', (e, product, country) => {
    const c = homeCopy(e, DEFAULT_PRICING, 'kadisasa.com');
    expect(c.hero.h1).toContain(product);
    expect(c.hero.h1).toContain(country);
    expect(c.hero.h1).toContain(c.heroAccent);
  });

  it('makes counterparts reciprocal', () => {
    for (const p of ALL_PAGES) {
      const c = counterpartOf(p);
      if (c) expect(counterpartOf(c), `${pagePath(p, 'en')} <-> ${pagePath(c, 'en')}`).toBe(p);
    }
  });
});
