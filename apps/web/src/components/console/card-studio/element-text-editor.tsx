'use client';

import { useRef } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  CARD_TEXT_VARS,
  TEMPLATE_VAR_META,
  unknownCardPlaceholders,
  type CustomElement,
} from '@harusi/schemas';
import {
  automaticPattern,
  automaticText,
  type CardTextContext,
} from '@/lib/card-image/custom-layout';

const MAX_LEN = 600;

interface ElementTextEditorProps {
  element: CustomElement;
  /** Language of the studio's own labels. */
  uiLocale: 'sw' | 'en';
  /** Language whose card text is being written (the canvas shows the same one). */
  ctx: CardTextContext;
  onChange: (content: CustomElement['content']) => void;
}

/**
 * The words of one card element. Empty means "automatic" (the event's own details); typed text may use
 * `{placeholders}` that each guest's card fills in. One language at a time: the other language falls
 * back to this text until it gets its own.
 */
export function ElementTextEditor({ element, uiLocale, ctx, onChange }: ElementTextEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const sw = uiLocale === 'sw';
  const cardLocale = ctx.locale;
  const value = element.content?.[cardLocale] ?? '';
  const otherLocale = cardLocale === 'sw' ? 'en' : 'sw';
  const fallback = !value ? (element.content?.[otherLocale] ?? '').trim() : '';
  const unknown = unknownCardPlaceholders(value);
  const pattern = automaticPattern(element.type, cardLocale);
  const auto = automaticText(element.type, ctx);
  const isFree = element.type === 'freeText';
  const langName = (l: 'sw' | 'en') =>
    l === 'sw' ? (sw ? 'Kiswahili' : 'Swahili') : sw ? 'Kiingereza' : 'English';

  const write = (next: string) => {
    const content = { ...(element.content ?? {}) };
    if (next) content[cardLocale] = next;
    else delete content[cardLocale];
    onChange(content.sw || content.en ? content : undefined);
  };

  const insert = (token: string) => {
    const ta = ref.current;
    const start = ta?.selectionStart ?? value.length;
    const end = ta?.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const spacer = before && !/\s$/.test(before) ? ' ' : '';
    const next = `${before}${spacer}${token}${value.slice(end)}`.slice(0, MAX_LEN);
    write(next);
    const caret = Math.min(start + spacer.length + token.length, next.length);
    requestAnimationFrame(() => {
      ta?.focus();
      ta?.setSelectionRange(caret, caret);
    });
  };

  const hint = fallback
    ? fallback
    : pattern
      ? `${sw ? 'Otomatiki' : 'Automatic'}: ${pattern}`
      : auto
        ? `${sw ? 'Otomatiki' : 'Automatic'}: ${auto}`
        : sw
          ? 'Andika maneno hapa...'
          : 'Type text here...';

  return (
    <div className="flex flex-col gap-1.5" data-testid="element-text-editor">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`el-text-${element.id}`} className="text-xs font-medium text-muted">
          {sw ? 'Maneno' : 'Text'} ({langName(cardLocale)})
        </label>
        {value && !isFree ? (
          <button
            type="button"
            onClick={() => write('')}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/10"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            {sw ? 'Rudisha otomatiki' : 'Back to automatic'}
          </button>
        ) : null}
      </div>
      <textarea
        id={`el-text-${element.id}`}
        ref={ref}
        rows={element.type === 'message' ? 4 : 2}
        maxLength={MAX_LEN}
        value={value}
        onChange={(e) => write(e.target.value)}
        placeholder={hint}
        className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-snug focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
      />
      <p className="text-[11px] leading-snug text-muted">
        {fallback
          ? sw
            ? `Hakuna maneno ya ${langName(cardLocale)}; wageni wa lugha hii wataona ya ${langName(otherLocale)}.`
            : `No ${langName(cardLocale)} text yet; guests in this language see the ${langName(otherLocale)} text.`
          : isFree
            ? sw
              ? 'Weka nafasi ya taarifa kwa kubofya kitufe hapa chini.'
              : 'Add a placeholder with the buttons below.'
            : sw
              ? 'Acha wazi kutumia taarifa za tukio. Nafasi kama {firstName} hujazwa kwa kila mgeni.'
              : 'Leave empty to use the event details. Placeholders like {firstName} are filled for each guest.'}
      </p>

      {unknown.length > 0 ? (
        <p
          role="alert"
          className="flex items-start gap-1.5 rounded-md bg-warning/10 px-2 py-1.5 text-[11px] font-medium text-warning"
        >
          <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {sw
            ? `${unknown.map((u) => `{${u}}`).join(', ')} si nafasi inayojulikana; itaonekana tupu kwenye kadi.`
            : `${unknown.map((u) => `{${u}}`).join(', ')} is not a placeholder; it will print blank on the card.`}
        </p>
      ) : null}

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-semibold text-muted">
          {sw ? 'Weka nafasi ya taarifa' : 'Insert a placeholder'}
        </span>
        <div className="flex flex-wrap gap-1">
          {CARD_TEXT_VARS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => insert(`{${v}}`)}
              title={`{${v}} · ${ctx.vars[v] || (sw ? '(tupu)' : '(empty)')}`}
              className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-[11px] text-ink hover:border-primary hover:bg-primary/5"
            >
              {TEMPLATE_VAR_META[v][uiLocale]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
