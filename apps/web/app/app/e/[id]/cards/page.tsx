'use client';

import { use, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Check, FileDown, Grid2x2, ImagePlus, Ruler, Sparkles } from 'lucide-react';
import {
  autoFixPaletteContrast,
  COLOR_PALETTE_PRESETS,
  contrastRatio,
  paletteContrastIssues,
  resolvePalette,
  sanitizeOverrides,
  themeContrastIssues,
  themeIds,
  themes,
  type PaletteKey,
  type PaletteOverrides,
  type ThemeId,
} from '@harusi/ui-tokens';
import { PaletteEditor } from '@/components/console/palette-editor';
import { PageHeader } from '@/components/console/page-header';
import { QueryState } from '@/components/console/query-state';
import { CardPreview } from '@/components/console/card-preview';
import { PrintCard, type PrintFormat } from '@/components/console/print-card';
import { CardStudioModal } from '@/components/console/card-studio';
import { Button } from '@/components/ui/button';
import { Banner, Card, Skeleton } from '@/components/ui/display';
import { SegmentedControl } from '@/components/ui/navigation';
import { TextField, Textarea } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { getRepository } from '@/lib/repo';
import { qk, useEvent } from '@/lib/queries';
import { useQuotaToast } from '@/components/console/quota';
import { minPrintSizeMm, printQrIssues, qrMatrix } from '@/lib/qr';
import { downloadBlob } from '@/lib/download';
import { cn } from '@/lib/cn';
import type { CardImageOptions } from '@/lib/card-canvas';
import { ornateStudioPreset, type OrnatePresetId } from '@/lib/card-image/ornate-presets';
import { useCardImageSrc } from '@/lib/use-card-image';
import {
  CARD_TEMPLATES,
  TEXT_TEMPLATES,
  cardTemplateOf,
  pick,
  type CardTemplate,
  type CustomCardDesign,
} from '@harusi/schemas';

const SAMPLE_PAYLOAD = 'v1.0192f1a0.preview0.2.1.MOCKSIG';
const TEMPLATE_LABEL = {
  classic: 'templateClassic',
  modern: 'templateModern',
  script: 'templateScript',
  botanical: 'templateBotanical',
  'floral-corner': 'templateFloralCorner',
  'wildflower-arch': 'templateWildflowerArch',
  'mandala-arch': 'templateMandalaArch',
  'marigold-garland': 'templateMarigoldGarland',
  custom: 'templateCustom',
} as const satisfies Record<CardTemplate, string>;
const COVERS = [
  { id: 'theme', value: '' },
  { id: 'sunset', value: 'linear-gradient(160deg,#7A3E2B 0%,#C2703D 45%,#E8B66B 100%)' },
  { id: 'garden', value: 'linear-gradient(160deg,#20402F 0%,#3F6E4E 50%,#A9C48E 100%)' },
] as const;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}

const QUICK_PALETTE_KEYS: readonly PaletteKey[] = ['primary', 'accent', 'surface', 'ink'];

function TemplateThumb({ options }: { options: CardImageOptions }) {
  const { src } = useCardImageSrc(options);
  if (!src) {
    return <div className="skeleton aspect-[640/940] w-full rounded-input border border-border" />;
  }
  return (
    <img
      src={src}
      alt=""
      width={640}
      height={940}
      loading="lazy"
      decoding="async"
      // Shimmer shows through until the server-rendered PNG arrives (it takes a second or two).
      className="skeleton aspect-[640/940] h-auto w-full rounded-input border border-border"
    />
  );
}

export default function CardsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations('cards');
  const tw = useTranslations('wizard');
  const tc = useTranslations('common');
  const ts = useTranslations('states');
  const toast = useToast();
  const queryClient = useQueryClient();
  const event = useEvent(id);
  const [themeId, setThemeId] = useState<ThemeId>('emerald-gold');
  const [cover, setCover] = useState('');
  const [palette, setPalette] = useState<PaletteOverrides>({});
  const [greeting, setGreeting] = useState('');
  const [dressCode, setDressCode] = useState('');
  const [extraNote, setExtraNote] = useState('');
  const [format, setFormat] = useState<PrintFormat>('A6');
  const [qrMm, setQrMm] = useState(30);
  const [view, setView] = useState<'phone' | 'print'>('phone');
  const [template, setTemplate] = useState<CardTemplate>('classic');
  const [customDesign, setCustomDesign] = useState<CustomCardDesign | undefined>(undefined);
  const [studioOpen, setStudioOpen] = useState(false);
  const uiLocale = useLocale() === 'en' ? 'en' : 'sw';
  const [dTitle, setDTitle] = useState('');
  const [dMessage, setDMessage] = useState('');
  const [dFooter, setDFooter] = useState('');
  const [dShowQr, setDShowQr] = useState(true);
  // The message line falls back to the saved WhatsApp invitation message, minus its link (empty: the default).
  const waTemplate = pick(event.data?.cardContent?.messages?.inviteWhatsapp, uiLocale) ?? '';

  useEffect(() => {
    if (!event.data) return;
    setThemeId(event.data.themeId);
    setCover(event.data.coverGradient);
    setPalette(sanitizeOverrides(event.data.palette));
    setGreeting(event.data.greeting);
    setDressCode(event.data.dressCode);
    setExtraNote(event.data.extraNote);
    setTemplate(cardTemplateOf(event.data.cardContent));
    const d = event.data.cardContent?.design;
    setDTitle(pick(d?.title, uiLocale) ?? '');
    setDMessage(pick(d?.message, uiLocale) ?? '');
    setDFooter(pick(d?.footer, uiLocale) ?? '');
    setDShowQr(d?.showQr !== false);
    setCustomDesign(d?.custom);
  }, [event.data, uiLocale]);

  const modules = useMemo(() => qrMatrix(SAMPLE_PAYLOAD).size, []);
  const minMm = minPrintSizeMm(modules);
  const issues = printQrIssues(qrMm, modules);
  const resolvedPalette = resolvePalette(themeId, palette);
  const contrastIssues = paletteContrastIssues(resolvedPalette);
  const debouncedPalette = useDebouncedValue(palette, 250);

  const save = useMutation({
    mutationFn: () =>
      getRepository().updateEvent(id, {
        themeId,
        coverGradient: cover,
        palette,
        greeting,
        dressCode,
        extraNote,
        // ADR 058: the shareable image's design lives with the rest of the card wording.
        cardContent: {
          ...(event.data?.cardContent ?? {}),
          design: {
            ...(event.data?.cardContent?.design ?? {}),
            template,
            title: { ...event.data?.cardContent?.design?.title, [uiLocale]: dTitle.trim() },
            message: { ...event.data?.cardContent?.design?.message, [uiLocale]: dMessage.trim() },
            footer: { ...event.data?.cardContent?.design?.footer, [uiLocale]: dFooter.trim() },
            showQr: dShowQr,
            ...(customDesign ? { custom: customDesign } : {}),
          },
        },
      }),
    onSuccess: async () => {
      toast({ tone: 'success', title: t('saved') });
      await queryClient.invalidateQueries({ queryKey: qk.event(id) });
    },
    onError: () => toast({ tone: 'error', title: ts('rolledBack') }),
  });
  const quota = useQuotaToast(id);
  const guests = useQuery({
    queryKey: qk.guests(id),
    queryFn: () => getRepository().listGuests(id),
  });
  const marked = (guests.data ?? []).filter((g) => g.printCard && g.cardKind === 'invitation');
  const fresh = marked.filter((g) => !g.cardGenerated).length;
  // ADR 042: the PDF holds every guest chosen for a printed card; new cards are generated (charged) once.
  const pdf = useMutation({
    mutationFn: (layout: 'single' | 'a4-4up' | 'test-sheet') =>
      getRepository().requestCardsPdf(id, {
        format,
        layout,
        ...(layout === 'test-sheet' ? {} : { marked: true }),
      }),
    onSuccess: async (blob, layout) => {
      downloadBlob(blob, `kadi-${layout}-${format}.pdf`);
      toast({ tone: 'success', title: t('pdfReady') });
      await queryClient.invalidateQueries({ queryKey: qk.guests(id) });
      await queryClient.invalidateQueries({ queryKey: qk.billing(id) });
    },
    onError: (e) => quota(e) || toast({ tone: 'error', title: ts('errorTitle') }),
  });

  return (
    <QueryState query={event} skeleton={<Skeleton className="h-96" />}>
      {(e) => {
        const data = {
          eventKind: e.eventKind,
          partnerA: e.partnerA,
          partnerB: e.partnerB,
          dateStart: e.dateStart,
          venueName: e.venueName,
          dressCode,
          themeId,
          coverGradient: cover,
          palette,
          greeting,
          extraNote,
          senderName: e.senderName,
          committeePhone: e.committeePhone,
          template,
          ...(TEXT_TEMPLATES.includes(template)
            ? { title: dTitle, message: dMessage, footer: dFooter, whatsappMessage: waTemplate }
            : {}),
          showQr: dShowQr,
          custom: customDesign,
        };
        return (
          <>
            <PageHeader
              title={t('title')}
              actions={
                <Button
                  onClick={() => save.mutate()}
                  loading={save.isPending}
                  disabled={contrastIssues.length > 0}
                >
                  {t('save')}
                </Button>
              }
            />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
              <div className="flex min-w-0 flex-col gap-5">
                <Card title={t('design')} titleId="tpl-h">
                  <p className="mb-3 text-sm text-muted">{t('designHint')}</p>

                  <div
                    className="mb-4 flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-3"
                    data-testid="template-colors-bar"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-ink">
                          {t('templateColors')}
                        </span>
                        <p className="text-xs text-muted">{t('templateColorsHint')}</p>
                      </div>
                      <a
                        href="#pal-h"
                        className="text-xs font-semibold text-primary underline hover:opacity-80"
                      >
                        {t('moreColors')}
                      </a>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {QUICK_PALETTE_KEYS.map((k) => (
                        <label
                          key={k}
                          className="flex cursor-pointer items-center gap-2 rounded-input border border-border bg-surface px-2 py-1.5 text-xs"
                        >
                          <input
                            type="color"
                            aria-label={t(`swatch.${k}`)}
                            value={resolvedPalette[k].toLowerCase()}
                            onChange={(ev) =>
                              setPalette((prev) => ({
                                ...prev,
                                [k]: ev.target.value.toUpperCase(),
                              }))
                            }
                            className="size-7 shrink-0 cursor-pointer rounded border border-border bg-surface p-0.5"
                            data-testid={`quick-palette-${k}`}
                          />
                          <span className="min-w-0 truncate font-medium text-ink">
                            {t(`swatch.${k}`)}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="scroll-row -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
                      {COLOR_PALETTE_PRESETS.map((preset) => {
                        const p = resolvePalette(themeId, preset.overrides);
                        const active =
                          p.primary === resolvedPalette.primary &&
                          p.surface === resolvedPalette.surface &&
                          p.accent === resolvedPalette.accent;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setPalette({ ...preset.overrides })}
                            className={cn(
                              'flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors',
                              active
                                ? 'border-primary bg-primary/10 font-semibold text-primary'
                                : 'border-border bg-surface text-ink hover:border-primary/40',
                            )}
                          >
                            <span className="flex -space-x-1" aria-hidden="true">
                              <span
                                className="size-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: p.surface }}
                              />
                              <span
                                className="size-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: p.primary }}
                              />
                              <span
                                className="size-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: p.accent }}
                              />
                            </span>
                            <span>{uiLocale === 'sw' ? preset.nameSw : preset.nameEn}</span>
                          </button>
                        );
                      })}
                    </div>
                    {contrastIssues.length > 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-input border border-danger/30 bg-danger/5 px-2.5 py-1.5 text-xs text-danger">
                        <span>{t('paletteUnreadable')}</span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setPalette(autoFixPaletteContrast(themeId, palette))}
                        >
                          {t('paletteAutoFix')}
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-labelledby="tpl-h">
                    {CARD_TEMPLATES.map((tpl) => (
                      <label
                        key={tpl}
                        className={cn(
                          'flex cursor-pointer flex-col gap-2 rounded-card border-2 p-2 transition-colors hover:border-primary/40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2',
                          template === tpl ? 'border-primary' : 'border-border',
                        )}
                        data-testid={`card-template-${tpl}`}
                      >
                        <input
                          type="radio"
                          name="card-template"
                          className="sr-only"
                          checked={template === tpl}
                          onChange={() => setTemplate(tpl)}
                        />
                        <TemplateThumb
                          options={{
                            template: tpl,
                            themeId,
                            partnerA: e.partnerA,
                            partnerB: e.partnerB,
                            eventKind: e.eventKind,
                            dateStart: e.dateStart,
                            venueName: e.venueName,
                            palette: debouncedPalette,
                            coverGradient: cover,
                            ...(TEXT_TEMPLATES.includes(tpl)
                              ? {
                                  title: dTitle,
                                  message: dMessage,
                                  footer: dFooter,
                                  whatsappMessage: waTemplate,
                                }
                              : {}),
                            showQr: dShowQr,
                            ...(tpl === 'custom' && customDesign ? { custom: customDesign } : {}),
                            seats: 2,
                            locale: uiLocale,
                          }}
                        />
                        <span className="flex items-center justify-between font-medium">
                          {t(TEMPLATE_LABEL[tpl])}
                          {template === tpl ? (
                            <Check className="size-5 text-primary" aria-hidden="true" />
                          ) : null}
                        </span>
                        <span className="text-xs text-muted">
                          {t(`${TEMPLATE_LABEL[tpl]}Hint`)}
                        </span>
                      </label>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-card border-2 border-primary/20 bg-primary/5 p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-ink">
                          {uiLocale === 'sw'
                            ? 'Studio ya Kadi (Drag & Drop)'
                            : 'Card Studio (Drag & Drop)'}
                        </h4>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                          {t('studioBadge')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {uiLocale === 'sw'
                          ? 'Buruta vipengele, badili fonti, weka picha au stika, na rekebisha mandhari na fremu.'
                          : 'Drag elements freely, change fonts, upload photos or stickers, and style your background and frame.'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        const presetMap: Partial<Record<CardTemplate, OrnatePresetId>> = {
                          'floral-corner': 'floralCorner',
                          'wildflower-arch': 'wildflowerArch',
                          'mandala-arch': 'mandalaArch',
                          'marigold-garland': 'marigoldGarland',
                        };
                        const presetId = presetMap[template];
                        if (presetId) {
                          setCustomDesign(ornateStudioPreset(presetId, resolvedPalette));
                        }
                        setTemplate('custom');
                        setStudioOpen(true);
                      }}
                      className="shrink-0"
                    >
                      <Sparkles className="mr-1.5 size-4" />
                      {t('openStudio')}
                    </Button>
                  </div>
                  {TEXT_TEMPLATES.includes(template) ? (
                    <div className="mt-4 flex flex-col gap-4">
                      <TextField
                        label={t('designTitle')}
                        hint={t('designTitleHint')}
                        maxLength={120}
                        value={dTitle}
                        onChange={(ev) => setDTitle(ev.target.value)}
                      />
                      <Textarea
                        label={t('designMessage')}
                        hint={t('designMessageHint')}
                        rows={3}
                        maxLength={400}
                        value={dMessage}
                        onChange={(ev) => setDMessage(ev.target.value)}
                      />
                      <TextField
                        label={t('designFooter')}
                        hint={t('designFooterHint')}
                        maxLength={120}
                        value={dFooter}
                        onChange={(ev) => setDFooter(ev.target.value)}
                      />
                    </div>
                  ) : null}
                  <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="size-5"
                      checked={dShowQr}
                      onChange={(ev) => setDShowQr(ev.target.checked)}
                      data-testid="card-design-qr"
                    />
                    {t('designShowQr')}
                  </label>
                </Card>

                <Card title={t('themes')} titleId="th-h">
                  <div
                    className="scroll-row -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2"
                    role="radiogroup"
                    aria-labelledby="th-h"
                  >
                    {themeIds.map((tid) => {
                      const th = themes[tid];
                      const ratio = contrastRatio(th.onPrimary, th.primary);
                      const ok = themeContrastIssues(th).length === 0;
                      return (
                        <label
                          key={tid}
                          className={cn(
                            'relative flex w-44 shrink-0 snap-start cursor-pointer flex-col gap-2 rounded-card border-2 p-3',
                            themeId === tid ? 'border-primary' : 'border-border',
                          )}
                        >
                          <input
                            type="radio"
                            name="theme"
                            className="sr-only"
                            checked={themeId === tid}
                            onChange={() => setThemeId(tid)}
                          />
                          <span
                            className="flex h-16 flex-col justify-end rounded-input p-2 text-lg text-white"
                            style={{ background: th.primary }}
                            aria-hidden="true"
                          >
                            A &amp; J
                            <span
                              className="mt-1 h-1 w-10 rounded"
                              style={{ background: th.accent }}
                            />
                          </span>
                          <span className="flex items-center justify-between font-medium">
                            {tw(`themes.${tid}`)}
                            {themeId === tid ? (
                              <Check className="size-5 text-primary" aria-hidden="true" />
                            ) : null}
                          </span>
                          <span className={cn('text-xs', ok ? 'text-success' : 'text-danger')}>
                            {ok
                              ? t('contrastOk', { ratio: ratio.toFixed(1) })
                              : t('contrastFail', { ratio: ratio.toFixed(1) })}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <fieldset className="mt-3">
                    <legend className="mb-2 text-sm font-semibold">{t('cover')}</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {COVERS.map((c) => (
                        <label
                          key={c.id}
                          className={cn(
                            'flex cursor-pointer flex-col items-center gap-1 rounded-card border-2 p-2 text-sm',
                            cover === c.value ? 'border-primary' : 'border-border',
                          )}
                        >
                          <input
                            type="radio"
                            name="cover"
                            className="sr-only"
                            checked={cover === c.value}
                            onChange={() => setCover(c.value)}
                          />
                          <span
                            className="flex h-10 w-full items-center justify-center rounded-input text-white"
                            style={{
                              background: c.value || resolvePalette(themeId, palette).primary,
                            }}
                            aria-hidden="true"
                          >
                            {c.id !== 'theme' ? <ImagePlus className="size-4" /> : null}
                          </span>
                          {c.id === 'theme'
                            ? tw('coverNone')
                            : c.id === 'sunset'
                              ? tw('coverSunset')
                              : tw('coverGarden')}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </Card>

                <Card title={t('palette')} titleId="pal-h">
                  <PaletteEditor
                    themeId={themeId}
                    overrides={palette}
                    onChange={setPalette}
                    issues={contrastIssues}
                  />
                </Card>

                <Card title={t('wording')} titleId="wd-h">
                  <div className="flex flex-col gap-4">
                    <Textarea
                      label={t('greeting')}
                      hint={t('greetingHint')}
                      rows={2}
                      value={greeting}
                      onChange={(ev) => setGreeting(ev.target.value)}
                    />
                    <TextField
                      label={t('dressCode')}
                      value={dressCode}
                      onChange={(ev) => setDressCode(ev.target.value)}
                    />
                    <Textarea
                      label={t('extraNote')}
                      optionalLabel={tc('optional')}
                      rows={2}
                      value={extraNote}
                      onChange={(ev) => setExtraNote(ev.target.value)}
                    />
                  </div>
                </Card>

                <Card title={t('printPreview')} titleId="pr-h">
                  <div className="flex flex-col gap-4">
                    <SegmentedControl<PrintFormat>
                      label={t('format')}
                      value={format}
                      onChange={setFormat}
                      options={[
                        { value: 'A6', label: 'A6' },
                        { value: 'A5', label: 'A5' },
                      ]}
                    />
                    <TextField
                      label={t('qrSize')}
                      type="number"
                      inputMode="decimal"
                      min={15}
                      max={60}
                      step={1}
                      value={qrMm}
                      onChange={(ev) => setQrMm(Number(ev.target.value))}
                      suffix="mm"
                      error={issues.length ? t('qrTooSmall', { min: minMm }) : undefined}
                      hint={!issues.length ? t('qrOk', { size: qrMm }) : undefined}
                      data-testid="qr-size"
                    />
                    <p className="flex items-start gap-2 text-sm text-muted">
                      <Ruler className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {t('printRules')}
                    </p>
                    {issues.length ? (
                      <Banner
                        tone="error"
                        live="assertive"
                        title={t('qrTooSmall', { min: minMm })}
                      />
                    ) : null}
                    <div className="flex flex-col gap-1" data-testid="print-generate">
                      <p className="font-semibold">{t('generateTitle')}</p>
                      <p className="text-sm text-muted">
                        {t('generateIntro', { count: marked.length })}
                      </p>
                      {marked.length ? (
                        <p className="text-sm text-muted">{t('generateNew', { count: fresh })}</p>
                      ) : (
                        <Link
                          href={`/app/e/${id}/guests`}
                          className="text-sm font-semibold text-primary underline"
                        >
                          {t('chooseGuests')}
                        </Link>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        icon={<FileDown className="size-4" aria-hidden="true" />}
                        disabled={issues.length > 0 || marked.length === 0}
                        onClick={() => pdf.mutate('single')}
                        loading={pdf.isPending && pdf.variables === 'single'}
                        data-testid="download-pdf"
                      >
                        {t('generateAll')}
                      </Button>
                      <Button
                        variant="secondary"
                        icon={<Ruler className="size-4" aria-hidden="true" />}
                        onClick={() => pdf.mutate('test-sheet')}
                        loading={pdf.isPending && pdf.variables === 'test-sheet'}
                      >
                        {t('testSheet')}
                      </Button>
                      <Button
                        variant="secondary"
                        icon={<Grid2x2 className="size-4" aria-hidden="true" />}
                        disabled={issues.length > 0 || marked.length === 0}
                        onClick={() => pdf.mutate('a4-4up')}
                        loading={pdf.isPending && pdf.variables === 'a4-4up'}
                      >
                        {t('generateCollate')}
                      </Button>
                    </div>
                    <p className="text-sm text-muted">{t('testSheetHelp')}</p>
                  </div>
                </Card>
              </div>

              <aside className="flex w-full min-w-0 flex-col items-center gap-3 lg:sticky lg:top-20 lg:self-start">
                <SegmentedControl<'phone' | 'print'>
                  label={t('title')}
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'phone', label: t('phonePreview') },
                    { value: 'print', label: t('printPreview') },
                  ]}
                />
                {view === 'phone' ? (
                  <CardPreview data={data} sendHref={`/app/e/${id}/send`} />
                ) : (
                  <PrintCard
                    data={data}
                    format={format}
                    qrMm={qrMm}
                    payload={SAMPLE_PAYLOAD}
                    previewWidthPx={300}
                  />
                )}
              </aside>
            </div>

            {studioOpen && (
              <CardStudioModal
                open={studioOpen}
                onOpenChange={setStudioOpen}
                initialDesign={customDesign}
                onSave={(newDesign) => {
                  setCustomDesign(newDesign);
                  setTemplate('custom');
                }}
                event={{
                  partnerA: e.partnerA,
                  partnerB: e.partnerB,
                  coupleNames: e.partnerB ? `${e.partnerA} & ${e.partnerB}` : e.partnerA,
                  eventKind: e.eventKind,
                  dateStart: e.dateStart,
                  venueName: e.venueName,
                  dressCode,
                  senderName: e.senderName,
                  committeePhone: e.committeePhone,
                  themeId,
                  palette,
                }}
                locale={uiLocale}
              />
            )}
          </>
        );
      }}
    </QueryState>
  );
}
