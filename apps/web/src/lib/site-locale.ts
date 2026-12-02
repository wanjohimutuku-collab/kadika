import type { Locale } from '@harusi/i18n';
import { areaOf } from './surfaces';
import { counterpartsOf, getPage, marketOf, pageBySlug, routeSlugRedirect } from '@/content';

/**
 * Language of the public marketing site comes from the path:
 *
 *   /...       English, Tanzania (en-TZ) — the default edition
 *   /sw/...    Swahili, Tanzania (sw-TZ), the same pages rendered in Swahili
 *   /ke/...    English, Kenya (en-KE) — unchanged
 *
 * `/sw/x` is rewritten to `/x` with the language set, so there is one route tree. `/en` and
 * `/en/x` answer with a 301 to their canonical `/` and `/x`. Old `?lang=` URLs answer with a
 * 301 to the canonical URL. A TZ URL whose slug is in the wrong locale 301s to the right one
 * (see `routeSlugRedirect`).
 */

export type SiteMarket = 'tz' | 'ke' | 'ug';

export type LocaleRoute =
  | { action: 'redirect'; location: string }
  | { action: 'rewrite'; path: string; locale: Locale; market: SiteMarket }
  | { action: 'next'; locale: Locale; market: SiteMarket };

const isUnder = (p: string, prefix: string) => p === prefix || p.startsWith(`${prefix}/`);

export function isSitePath(path: string): boolean {
  return areaOf(path) === 'public' && !isUnder(path, '/dev') && !isUnder(path, '/gate-join');
}

/** `/sw/x` → `/x`, `/sw` → `/`; other paths unchanged. */
export function stripSwPrefix(path: string): string {
  if (path === '/sw') return '/';
  return path.startsWith('/sw/') ? path.slice(3) : path;
}

/** The Swahili TZ URL of a TZ path. */
export function swPath(path: string): string {
  return path === '/' ? '/sw' : `/sw${path}`;
}

const withQuery = (path: string, params: URLSearchParams) => {
  const q = params.toString();
  return q ? `${path}?${q}` : path;
};

const TZ_STATIC_PATHS = new Set(['/', '/bei', '/programu', '/jaribu']);

function resolveLangTarget(
  bare: string,
  market: SiteMarket,
  targetLang: 'sw' | 'en',
): string | null {
  if (market === 'tz') {
    if (TZ_STATIC_PATHS.has(bare)) return targetLang === 'sw' ? swPath(bare) : bare;
    if (!bare.startsWith('/')) return null;
    const slug = bare.slice(1);
    if (!slug || slug.includes('/')) return null;
    const match = pageBySlug(slug, 'tz');
    if (!match) return null;
    return targetLang === 'sw' ? `/sw/${match.page.slug}` : `/${match.page.slugEn}`;
  }

  if (targetLang === 'en') return bare;

  if (market === 'ke') {
    if (bare === '/ke') return '/sw';
    const slug = bare.startsWith('/ke/') ? bare.slice(4) : '';
    const page = slug ? getPage(slug, 'ke') : undefined;
    const tz = page ? counterpartsOf(page).find((c) => marketOf(c) === 'tz') : undefined;
    return tz ? `/sw/${tz.slug}` : bare;
  }

  if (bare === '/ug') return '/sw';
  const slug = bare.startsWith('/ug/') ? bare.slice(4) : '';
  const page = slug ? getPage(slug, 'ug') : undefined;
  const tz = page ? counterpartsOf(page).find((c) => marketOf(c) === 'tz') : undefined;
  return tz ? `/sw/${tz.slug}` : null;
}

export function routeSiteLocale(pathname: string, search: string): LocaleRoute | null {
  // /en and /en/x are retired — 301 to the English canonical.
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const stripped = pathname === '/en' ? '/' : pathname.slice(3);
    const params = new URLSearchParams(search);
    params.delete('lang');
    const slug = stripped === '/' ? '' : stripped.slice(1);
    const match = slug && !slug.includes('/') ? pageBySlug(slug, 'tz') : null;
    const target = match ? `/${match.page.slugEn}` : stripped;
    return { action: 'redirect', location: withQuery(target, params) };
  }

  const swPrefixed = pathname === '/sw' || pathname.startsWith('/sw/');
  const bare = swPrefixed ? stripSwPrefix(pathname) : pathname;
  if (!isSitePath(bare)) return null;

  const market: SiteMarket = isUnder(bare, '/ke') ? 'ke' : isUnder(bare, '/ug') ? 'ug' : 'tz';

  // Legacy ?lang=sw|en — redirect to the clean language-specific URL (or self-canonicalize if unmapped).
  const params = new URLSearchParams(search);
  const legacy = params.get('lang');
  if (legacy === 'sw' || legacy === 'en') {
    params.delete('lang');
    const target = resolveLangTarget(bare, market, legacy);
    if (target) return { action: 'redirect', location: withQuery(target, params) };
  }

  if (market !== 'tz') return { action: 'next', locale: 'en', market };

  // Old SW root slug or wrong-locale slug under /sw: single 301 to the right-locale canonical.
  const slugRedirect = routeSlugRedirect(pathname);
  if (slugRedirect) return { action: 'redirect', location: withQuery(slugRedirect, params) };

  if (swPrefixed) return { action: 'rewrite', path: bare, locale: 'sw', market };
  return { action: 'next', locale: 'en', market };
}

/** `/sw...` → `'sw'`; `/ke...` → `'ke'`; `/ug...` → `'ug'`; else `'en'`. */
export function editionOfPath(href: string): 'sw' | 'en' | 'ke' | 'ug' {
  const path = href.replace(/[?#].*$/, '');
  if (isUnder(path, '/sw')) return 'sw';
  if (isUnder(path, '/ke')) return 'ke';
  if (isUnder(path, '/ug')) return 'ug';
  return 'en';
}
