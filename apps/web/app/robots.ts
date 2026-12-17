import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/**
 * Private surfaces stay out of search. Guest cards (/c, /s) rely on `noindex, nofollow` headers and
 * metadata so crawlers can see the directive rather than being blocked from reading it, while /k
 * renders a real public card-code lookup page. Plain /jaribu pages are allowed, while ?query variants
 * are blocked. `/icons/` is not listed: it holds the logo the structured data points to.
 */
export const ALLOWED = [
  '/',
  // Sample cards on public pages (made-up names). Guest cards use `token=`/`code=` and stay blocked.
  '/api/card-image?preview=1&',
  '/jaribu$',
  '/en/jaribu$',
  '/sw/jaribu$',
];

export const PRIVATE = [
  '/app',
  '/ops',
  '/dev',
  '/api/',
  '/login',
  '/sw/login',
  '/gate-join',
  '/jaribu?',
  '/en/jaribu?',
  '/sw/jaribu?',
];

/**
 * Search and answer engines named in the kit (sitemap.md § Technical), allowed explicitly. A crawler
 * that matches its own group ignores `*`, so each group repeats the exact same rules. Training
 * crawlers (GPTBot, ClaudeBot, Google-Extended) fall under `*` until the owner decides on them.
 */
export const SEARCH_BOTS = [
  'Googlebot',
  'Bingbot',
  'Applebot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'Claude-SearchBot',
  'Claude-User',
  'DuckAssistBot',
  'MistralAI-User',
] as const;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: [...SEARCH_BOTS], allow: ALLOWED, disallow: PRIVATE },
      { userAgent: '*', allow: ALLOWED, disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
