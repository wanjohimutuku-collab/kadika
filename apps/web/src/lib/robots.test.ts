import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import robots, { SEARCH_BOTS } from '../../app/robots';
import { SITEMAP_EDITIONS, sitemapEntries } from './sitemap';

type Rule = { allow: boolean; pattern: string };

/** A robots path pattern as Google reads it: a prefix, `*` for any run of characters, `$` for the end. */
function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$');
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`).test(path);
}

/** Google's rule: the longest matching pattern wins, and on a tie `Allow` wins. */
function allowed(rules: Rule[], path: string): boolean {
  let best: Rule | null = null;
  for (const r of rules) {
    if (!matches(r.pattern, path)) continue;
    if (
      !best ||
      r.pattern.length > best.pattern.length ||
      (r.pattern.length === best.pattern.length && r.allow)
    )
      best = r;
  }
  return !best || best.allow;
}

const list = (v: string | string[] | undefined) => (v === undefined ? [] : [v].flat());

function rulesFor(agent: string): Rule[] {
  const groups = [robots().rules].flat();
  const group =
    groups.find((g) => list(g.userAgent).includes(agent)) ??
    groups.find((g) => list(g.userAgent).includes('*'));
  if (!group) throw new Error(`no robots group for ${agent}`);
  return [
    ...list(group.allow).map((pattern) => ({ allow: true, pattern })),
    ...list(group.disallow).map((pattern) => ({ allow: false, pattern })),
  ];
}

const sitemapPaths = SITEMAP_EDITIONS.flatMap((e) => sitemapEntries(e)).map(
  (e) => new URL(e.loc).pathname,
);

describe('robots.txt', () => {
  it.each([...SEARCH_BOTS, '*'])('lets %s crawl every sitemap URL', (agent) => {
    const rules = rulesFor(agent);
    expect(sitemapPaths.length).toBeGreaterThan(40);
    expect(sitemapPaths.filter((p) => !allowed(rules, p))).toEqual([]);
  });

  it('lets crawlers fetch the logo and AI/sitemap discovery endpoints', () => {
    expect(allowed(rulesFor('Googlebot'), '/icons/512.png')).toBe(true);
    for (const agent of [...SEARCH_BOTS, '*']) {
      const rules = rulesFor(agent);
      expect(allowed(rules, '/llms.txt'), agent).toBe(true);
      expect(allowed(rules, '/llms-full.txt'), agent).toBe(true);
      expect(allowed(rules, '/sitemap.xml'), agent).toBe(true);
    }
  });

  it('lets crawlers fetch sample cards but never a guest card image', () => {
    const rules = rulesFor('Googlebot');
    expect(allowed(rules, '/api/card-image?preview=1&template=classic')).toBe(true);
    expect(allowed(rules, '/api/card-image?token=abc')).toBe(false);
    expect(allowed(rules, '/api/card-image?code=KH-4826')).toBe(false);
  });

  it.each([
    '/app',
    '/app/events',
    '/ops',
    '/dev',
    '/login',
    '/sw/login',
    '/gate-join',
    '/gate-join/1234',
    '/api/x',
    '/jaribu?names=Asha',
    '/en/jaribu?names=Asha',
    '/sw/jaribu?names=Asha',
  ])('keeps %s out', (path) => {
    expect(allowed(rulesFor('Googlebot'), path)).toBe(false);
    expect(allowed(rulesFor('*'), path)).toBe(false);
  });

  it.each([
    '/ke',
    '/ke/privacy',
    '/kuhusu',
    '/kadi-ya-harusi-mtandaoni',
    '/en/kuhusu',
    '/jaribu',
    '/en/jaribu',
    '/sw/jaribu',
    '/c/abc',
    '/s/KH4826',
    '/k',
    '/en/k',
    '/sw/k',
  ])('does not block %s', (path) => {
    expect(allowed(rulesFor('Googlebot'), path)).toBe(true);
    expect(allowed(rulesFor('*'), path)).toBe(true);
  });
});
