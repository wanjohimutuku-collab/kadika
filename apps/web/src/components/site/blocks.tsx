import type { HTMLAttributes, ReactNode } from 'react';
import { SiteLink as Link } from '@/components/site/site-link';
import { ArrowUpRight, Plus, QrCode, Send, Users, Wallet } from 'lucide-react';
import { cn } from '@/lib/cn';
import { JsonLd } from './json-ld';

/**
 * Layout blocks of the Kadi Sasa marketing site (kit templates.md § Shared components). Server components,
 * no client JS. They use the `ks-*` tokens, so they only look right inside the `.ks` public layout.
 *
 * 2026-11 redesign: warm editorial paper, nested "bezel" cards (outer tray + inner core), pill buttons
 * with the arrow in its own circle, eyebrow tags over headings, CSS-only scroll reveals (globals.css).
 */

export interface SiteLink {
  href: string;
  label: string;
}

type ButtonKind = 'primary' | 'secondary' | 'onDark' | 'outlineOnDark';

const btnBase =
  'group inline-flex min-h-12 items-center justify-center gap-3 rounded-full whitespace-nowrap text-base font-semibold transition-[transform,background-color,color,box-shadow] duration-500 ks-ease active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-2';

/** Primary = indigo-blue gradient pill, secondary = white bordered pill, onDark = white pill on navy bands. */
export function siteButton(kind: ButtonKind = 'primary') {
  return cn(
    btnBase,
    kind === 'primary' &&
      'bg-gradient-to-r from-[#4f46e5] to-[#3b82f6] py-1.5 pr-1.5 pl-6 text-white shadow-[0_12px_26px_-10px_rgb(79_70_229/0.55)] hover:brightness-105',
    kind === 'secondary' &&
      'border border-[#e3e8ee] bg-white px-6 text-[#0a2640] shadow-xs hover:border-[#5469d4]/50 hover:bg-[#f6f9fc] hover:text-[#5469d4]',
    kind === 'onDark' && 'bg-white py-1.5 pr-1.5 pl-6 text-[#0a2640] shadow-xs hover:bg-[#f6f9fc]',
    kind === 'outlineOnDark' &&
      'px-6 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)] hover:bg-white/10',
  );
}

/** The trailing arrow sits in its own circle and moves on hover (button-in-button). */
function ArrowDot({ dark }: { dark?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 items-center justify-center rounded-full transition-transform duration-500 ks-ease group-hover:translate-x-0.5 group-hover:-translate-y-px group-hover:scale-105',
        dark ? 'bg-[#f6f9fc] text-[#0a2640]' : 'bg-white/15 text-white',
      )}
    >
      <ArrowUpRight className="size-[18px]" strokeWidth={1.75} />
    </span>
  );
}

/** A call-to-action link: filled kinds get the arrow circle, outline kinds stay text-only. */
export function PillLink({
  href,
  kind = 'primary',
  children,
  className,
}: {
  href: string;
  kind?: ButtonKind;
  children: ReactNode;
  className?: string;
}) {
  const withArrow = kind === 'primary' || kind === 'onDark';
  return (
    <Link href={href} className={cn(siteButton(kind), className)}>
      {children}
      {withArrow ? <ArrowDot dark={kind === 'onDark'} /> : null}
    </Link>
  );
}

/** Content width wrapper: 1120 px max, 16 px gutters on phones. */
export function Container({
  children,
  className,
  as: Tag = 'div',
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn('mx-auto w-full max-w-[1120px] px-4 md:px-6', className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Tiny pill over a heading. */
export function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <p
      className={cn(
        'inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-semibold tracking-[0.18em] uppercase',
        dark
          ? 'border border-white/15 bg-white/10 text-[#93c5fd]'
          : 'border border-[#e3e8ee] bg-white text-[#5469d4]',
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 rounded-full', dark ? 'bg-[#00ec64]' : 'bg-[#5469d4]')}
      />
      {children}
    </p>
  );
}

export function SectionHeading({
  id,
  children,
  sub,
  eyebrow,
  dark,
  center,
}: {
  id: string;
  children: ReactNode;
  sub?: ReactNode;
  eyebrow?: string;
  dark?: boolean;
  center?: boolean;
}) {
  return (
    <div
      className={cn('flex max-w-2xl flex-col gap-4', center && 'mx-auto items-center text-center')}
    >
      {eyebrow ? <Eyebrow dark={dark}>{eyebrow}</Eyebrow> : null}
      <h2
        id={id}
        className={cn(
          'text-[28px] leading-[1.1] font-bold tracking-[-0.025em] md:text-[42px]',
          dark ? 'text-white' : 'text-[#0a2640]',
        )}
      >
        {children}
      </h2>
      {sub ? (
        <p className={cn('text-lg leading-relaxed', dark ? 'text-white/75' : 'text-[#494d59]')}>
          {sub}
        </p>
      ) : null}
    </div>
  );
}

export function Hero({
  h1,
  sub,
  primary,
  secondary,
  visual,
  eyebrow,
  footnote,
}: {
  h1: string;
  sub: string;
  primary: SiteLink;
  secondary?: SiteLink;
  visual?: ReactNode;
  eyebrow?: string;
  /** Short reassurance line under the buttons. */
  footnote?: ReactNode;
}) {
  return (
    // Pulled up under the floating header so the light reaches the top edge.
    <section className="ks-mesh relative -mt-20 overflow-hidden md:-mt-24">
      <Container className="grid min-h-[min(92dvh,860px)] gap-12 pt-32 pb-20 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-16 md:pt-44 md:pb-28">
        <div className="flex flex-col gap-6">
          {eyebrow ? (
            <div className="ks-enter">
              <Eyebrow>{eyebrow}</Eyebrow>
            </div>
          ) : null}
          <h1 className="ks-enter text-[40px] leading-[1.02] font-bold tracking-[-0.035em] text-ks-green-900 md:text-[52px] xl:text-[64px]">
            {h1}
          </h1>
          <p className="ks-enter-2 max-w-xl text-lg leading-relaxed text-ks-muted md:text-xl">
            {sub}
          </p>
          <div className="ks-enter-3 flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <PillLink href={primary.href}>{primary.label}</PillLink>
            {secondary ? (
              <PillLink href={secondary.href} kind="secondary">
                {secondary.label}
              </PillLink>
            ) : null}
          </div>
          {footnote ? <div className="ks-enter-3 text-sm text-ks-muted">{footnote}</div> : null}
        </div>
        {visual ? (
          <div className="ks-enter-2 flex justify-center md:justify-end">{visual}</div>
        ) : null}
      </Container>
    </section>
  );
}

/**
 * The quotable 40–60 word answer, placed high on the page for search and AI answers. Rendered as
 * a self-contained "answer card" so the passage reads as an authoritative snippet rather than a
 * side-note: soft white panel, centred gold accent bar, a `?` glyph next to the eyebrow, and a
 * wider line-height on the body copy to invite reading.
 */
const ANSWER_ICONS = [Send, Users, QrCode, Wallet] as const;

export function AnswerBlock({
  label,
  text,
  badges,
}: {
  label: string;
  text: string;
  badges?: readonly string[];
}) {
  return (
    <Container as="section" aria-label={label} className="py-10 md:py-14">
      <div className="ks-reveal grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className={cn('space-y-4', badges?.length ? 'lg:col-span-7' : 'lg:col-span-12')}>
          <Eyebrow>{label}</Eyebrow>
          <p className="font-serif text-[18px] leading-[1.62] text-ks-ink sm:text-[20px] md:text-[22px] md:leading-[1.55]">
            {text}
          </p>
        </div>
        {badges?.length ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
            {badges.map((b, i) => {
              const Icon = ANSWER_ICONS[i % ANSWER_ICONS.length]!;
              return (
                <li
                  key={b}
                  className="group flex items-start gap-3 rounded-2xl border border-ks-line/80 bg-white/80 p-4 transition-colors duration-300 hover:border-ks-green-700/30 hover:bg-white"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ks-green-100/80 text-ks-green-800"
                  >
                    <Icon className="size-[18px]" strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0">
                    <span className="block font-mono text-[10px] font-semibold tracking-widest text-ks-muted">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug font-semibold text-ks-ink">
                      {b}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </Container>
  );
}

export function Steps({ items }: { items: { title: string; body?: string }[] }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
      {items.map((s, i) => (
        <li key={s.title} className="ks-bezel ks-reveal">
          <div className="ks-core flex h-full flex-col gap-6 p-6">
            <span
              aria-hidden="true"
              className="tabular font-ks-names text-[40px] leading-none text-ks-green-700 italic"
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="flex flex-col gap-2">
              <h3 className="text-lg font-semibold">{s.title}</h3>
              {s.body ? <p className="leading-relaxed text-ks-muted">{s.body}</p> : null}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function CompareTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: string[][];
}) {
  return (
    <div className="qw-card overflow-hidden">
      <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
        <table className="w-full min-w-[30rem] border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-[#e3e8ee] bg-[#f6f9fc]">
              {head.map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  className={cn(
                    'px-5 py-4 text-xs font-semibold tracking-wider uppercase',
                    i === head.length - 1 ? 'text-[#5469d4]' : 'text-[#494d59]',
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="border-b border-[#e3e8ee] last:border-0">
                {r.map((c, j) =>
                  j === 0 ? (
                    <th key={j} scope="row" className="px-5 py-4 font-semibold text-[#0a2640]">
                      {c}
                    </th>
                  ) : (
                    <td key={j} className="px-5 py-4 align-top text-sm text-[#494d59]">
                      {c}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Questions as crisp accordion rows in the Quickwork navy/indigo/ice-slate palette. Questions are H3s
 * under the section's own H2; pass `heading="h2"` where the list sits straight under the page's H1.
 */
export function FaqList({
  items,
  heading: Question = 'h3',
}: {
  items: { q: string; a: string }[];
  heading?: 'h2' | 'h3';
}) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((f) => (
        <details
          key={f.q}
          className="group overflow-hidden rounded-2xl border border-[#e3e8ee] bg-white shadow-[0_6px_20px_-14px_rgb(10_38_64/0.14)] transition-colors open:border-[#5469d4]/45 open:bg-[#f6f9fc]/60"
        >
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#f6f9fc]/70 md:px-6">
            <Question className="text-base font-bold text-[#0a2640] md:text-[17px]">{f.q}</Question>
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#e3e8ee] bg-[#f6f9fc] text-[#5469d4] transition-all duration-300 group-open:rotate-45 group-open:border-[#5469d4] group-open:bg-[#5469d4] group-open:text-white"
            >
              <Plus className="size-4" strokeWidth={2} />
            </span>
          </summary>
          <p className="max-w-2xl px-5 pb-5 text-sm leading-relaxed text-[#494d59] md:px-6 md:text-[15px]">
            {f.a}
          </p>
        </details>
      ))}
    </div>
  );
}

/** Questions as disclosure rows, plus the matching FAQPage structured data. */
export function Faq({
  id = 'maswali',
  title,
  items,
  eyebrow,
  emitSchema = true,
}: {
  id?: string;
  title: string;
  items: { q: string; a: string }[];
  eyebrow?: string;
  emitSchema?: boolean;
}) {
  return (
    <section aria-labelledby={id} className="bg-white py-16 md:py-24">
      <Container className="grid gap-10 md:grid-cols-[0.78fr_1.22fr] md:gap-14">
        {emitSchema ? (
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: items.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            }}
          />
        ) : null}
        <div className="flex flex-col gap-5 md:sticky md:top-28 md:self-start">
          <div className="flex flex-col gap-3">
            {eyebrow ? (
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e3e8ee] bg-[#f6f9fc] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5469d4]">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[#5469d4]" />
                {eyebrow}
              </p>
            ) : null}
            <h2
              id={id}
              className="text-[30px] leading-[1.12] font-bold tracking-[-0.025em] text-[#0a2640] md:text-[42px]"
            >
              {title}
            </h2>
          </div>
          <div className="hidden rounded-2xl border border-[#e3e8ee] bg-[#f6f9fc] p-5 md:block">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5469d4]">
              {items.length} answers
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#494d59]">
              Everything you need to know about WhatsApp/SMS delivery, offline QR scanning, and
              direct-to-host contributions.
            </p>
          </div>
        </div>
        <div className="ks-reveal">
          <FaqList items={items} />
        </div>
      </Container>
    </section>
  );
}

export function CtaBand({
  text,
  primary,
  secondary,
  eyebrow,
}: {
  text: string;
  primary: SiteLink;
  secondary?: SiteLink;
  eyebrow?: string;
}) {
  return (
    <Container as="section" className="pb-20 md:pb-28">
      <div className="qw-navy-band ks-reveal relative overflow-hidden rounded-[2rem] border border-[#5469d4]/30 px-6 py-16 text-white shadow-[0_24px_56px_-20px_rgb(10_38_64/0.4)] md:px-16 md:py-24">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-2xl flex-col gap-5">
            {eyebrow ? <Eyebrow dark>{eyebrow}</Eyebrow> : null}
            <p className="text-[30px] leading-[1.1] font-bold tracking-[-0.025em] md:text-[48px]">
              {text}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <PillLink href={primary.href} kind="onDark">
              {primary.label}
            </PillLink>
            {secondary ? (
              <PillLink href={secondary.href} kind="outlineOnDark">
                {secondary.label}
              </PillLink>
            ) : null}
          </div>
        </div>
      </div>
    </Container>
  );
}
