import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_PRICING } from '@harusi/schemas/billing';
import { ALL_PAGES, marketOf, pagePath } from '@/content';

vi.mock('server-only', () => ({}));

const { ContentPage } = await import('./content-page');

const headingLevels = (html: string) =>
  [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));

describe('content page headings', () => {
  const cases = ALL_PAGES.filter((p) => p.slug).flatMap((p) =>
    (marketOf(p) === 'tz' ? (['sw', 'en'] as const) : (['en'] as const)).map(
      (l) => [`${l} ${pagePath(p, l)}`, p, l] as const,
    ),
  );

  it.each(cases)('%s has one H1 and never skips a level', (_name, page, locale) => {
    const levels = headingLevels(
      renderToStaticMarkup(<ContentPage page={page} locale={locale} catalog={DEFAULT_PRICING} />),
    );
    expect(levels[0]).toBe(1);
    expect(levels.filter((n) => n === 1)).toHaveLength(1);
    levels.slice(1).forEach((n, i) => expect(n - levels[i]!).toBeLessThanOrEqual(1));
  });
});
