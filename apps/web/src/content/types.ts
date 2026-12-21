import type { Locale } from '@harusi/i18n';
import type { CardTemplate } from '@harusi/schemas/card-content';
import type { THEME_GRADIENTS } from '@/lib/demo-card';

type ThemeId = keyof typeof THEME_GRADIENTS;

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h3'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'note'; text: string }
  /** Sample card images drawn by the real card renderer. */
  | { t: 'cards'; items: SampleCard[] }
  /** Per-card tiers from the live price catalogue, so the page never quotes a stale price. */
  | { t: 'pricing' }
  /** Internal links by Swahili slug (same market), each with a short line of context. */
  | { t: 'links'; items: { slug: string; label: string; text: string }[] };

export interface SampleCard {
  /** Caption under the card and the start of its alt text. */
  label: string;
  hosts: string;
  eventKind: string;
  dateISO: string;
  venue: string;
  guest: string;
  template: CardTemplate;
  theme: ThemeId;
  /** Who invites; the default committee line when left out. */
  sender?: string;
  dress?: string;
  seats?: 1 | 2;
  /** The organiser's own message line; the built-in one when left out. */
  message?: string;
  /** Draws a contribution card (kadi ya mchango) instead of an invitation. */
  contribution?: boolean;
}

export interface Section {
  id: string;
  h2: string;
  blocks: Block[];
}

export interface Faq {
  q: string;
  a: string;
}

export interface PageText {
  /** <title>, about 60 characters. */
  title: string;
  /** Meta description, about 155 characters. */
  description: string;
  h1: string;
  /** Direct answer in 40 to 60 words, shown first so search and AI answers can quote it. */
  answer: string;
  sections: Section[];
  faq?: Faq[];
  /** Short label for footer and related-link lists. */
  nav: string;
}

export type PageGroup = 'product' | 'guide' | 'company' | 'legal';

export type Market = 'tz' | 'ke' | 'ug';

export interface ContentPageDef {
  /** Market the page targets; Tanzania is the default. Kenya pages live under `/ke`; Uganda under `/ug`. */
  market?: Market;
  /** Same-topic page in the other market, for cross-market hreflang. */
  counterpart?: { market: Market; slug: string };
  /** URL slug in Swahili. For TZ this is the `/sw/<slug>` path segment; KE pages reuse their EN slug. Empty for the market home. */
  slug: string;
  /** URL slug in English. For TZ this is the `/<slugEn>` path segment; on KE it equals `slug`. */
  slugEn: string;
  group: PageGroup;
  schema: 'Article' | 'WebPage';
  /** ISO date when first published; falls back to `updated` if omitted. */
  published?: string;
  /** ISO date; shown on the page, in structured data and in the sitemap. */
  updated: string;
  /** Slugs in the same market, or `tz:slug` / `ke:slug` to link across markets. */
  related: string[];
  /** Legal drafts show a banner until a lawyer has reviewed them. */
  draft?: boolean;
  sw: PageText;
  en: PageText;
}

export type { Locale };
