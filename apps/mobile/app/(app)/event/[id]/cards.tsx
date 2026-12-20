import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { router, useGlobalSearchParams } from 'expo-router';
import {
  cardTemplateOf,
  pick,
  type CardTemplate,
  type CardTemplateColors,
  type CustomCardBackground,
} from '@harusi/schemas';
import {
  CARD_GRADIENT_PRESETS,
  COLOR_PALETTE_PRESETS,
  PALETTE_KEYS,
  autoFixPaletteContrast,
  buildLinearGradient,
  generatePaletteFromColor,
  normalizeHex,
  paletteContrastIssues,
  resolvePalette,
  sanitizeOverrides,
  themeIds,
  themePalette,
  themes,
  type PaletteKey,
  type PaletteOverrides,
  type ThemeId,
} from '@harusi/ui-tokens';
import { WEB_URL, getRepository } from '../../../../src/lib/repo';
import { useEvent, useUpdateEvent } from '../../../../src/lib/queries';
import { useLocale, useT } from '../../../../src/lib/i18n';
import { radius, spacing, useColors } from '../../../../src/lib/theme';
import { AppHeader } from '../../../../src/ui/header';
import { Icon } from '../../../../src/ui/icons';
import { Banner, Button, Field, Screen, SectionTitle, Skeleton, Txt } from '../../../../src/ui/kit';

type Layout = { format: 'A6' | 'A5'; layout: 'single' | 'a4-4up' | 'test-sheet'; label: string };

const blobToBase64 = (b: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });

const TEMPLATE_INFO: { id: CardTemplate; labelKey: string; hintKey: string }[] = [
  { id: 'classic', labelKey: 'cards.templateClassic', hintKey: 'cards.templateClassicHint' },
  {
    id: 'family-invite',
    labelKey: 'cards.templateFamilyInvite',
    hintKey: 'cards.templateFamilyInviteHint',
  },
  { id: 'modern', labelKey: 'cards.templateModern', hintKey: 'cards.templateModernHint' },
  { id: 'script', labelKey: 'cards.templateScript', hintKey: 'cards.templateScriptHint' },
  { id: 'botanical', labelKey: 'cards.templateBotanical', hintKey: 'cards.templateBotanicalHint' },
  {
    id: 'floral-corner',
    labelKey: 'cards.templateFloralCorner',
    hintKey: 'cards.templateFloralCornerHint',
  },
  {
    id: 'wildflower-arch',
    labelKey: 'cards.templateWildflowerArch',
    hintKey: 'cards.templateWildflowerArchHint',
  },
  {
    id: 'mandala-arch',
    labelKey: 'cards.templateMandalaArch',
    hintKey: 'cards.templateMandalaArchHint',
  },
  {
    id: 'marigold-garland',
    labelKey: 'cards.templateMarigoldGarland',
    hintKey: 'cards.templateMarigoldGarlandHint',
  },
  {
    id: 'baroque-cross',
    labelKey: 'cards.templateBaroqueCross',
    hintKey: 'cards.templateBaroqueCrossHint',
  },
  {
    id: 'baroque-monogram',
    labelKey: 'cards.templateBaroqueMonogram',
    hintKey: 'cards.templateBaroqueMonogramHint',
  },
  { id: 'custom', labelKey: 'cards.templateCustom', hintKey: 'cards.templateCustomHint' },
];

const MOBILE_SWATCH_CHOICES = [
  '#0F5C4D',
  '#1F3A5F',
  '#7A1F3D',
  '#581C87',
  '#9A3B1F',
  '#B8893B',
  '#D4AF37',
  '#2D5A3D',
  '#9D174D',
  '#0F5C66',
  '#FFFFFF',
  '#FAF7F2',
  '#F3EEE6',
  '#0E1B2E',
  '#0A0A07',
  '#5F6368',
] as const;

const ORNAMENT_ROLES = [
  { key: 'names', labelKey: 'cards.colorNames' },
  { key: 'ornament', labelKey: 'cards.colorOrnament' },
  { key: 'ornamentAccent', labelKey: 'cards.colorOrnamentAccent' },
  { key: 'frame', labelKey: 'cards.colorFrame' },
] as const;

export default function Cards() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const t = useT();
  const c = useColors();
  const { locale } = useLocale();
  const eventQuery = useEvent(id);
  const updateEvent = useUpdateEvent(id);

  const [template, setTemplate] = useState<CardTemplate>('classic');
  const [themeId, setThemeId] = useState<ThemeId>('emerald-gold');
  const [palette, setPalette] = useState<PaletteOverrides>({});
  const [selectedRole, setSelectedRole] = useState<PaletteKey>('primary');
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [seedColor, setSeedColor] = useState('#0F5C4D');
  const [seedDraft, setSeedDraft] = useState<string | null>(null);
  const [seedMode, setSeedMode] = useState<'light' | 'dark'>('light');
  const [dBackground, setDBackground] = useState<CustomCardBackground | undefined>(undefined);
  const [gradFrom, setGradFrom] = useState('#FFFDF9');
  const [gradTo, setGradTo] = useState('#F3E7D3');
  const [gradAngle, setGradAngle] = useState(160);
  const [dColors, setDColors] = useState<CardTemplateColors>({});
  const [ornamentRole, setOrnamentRole] = useState<keyof CardTemplateColors>('names');
  const [ornamentDraft, setOrnamentDraft] = useState<string | null>(null);
  const [postPreviewUri, setPostPreviewUri] = useState<string | null>(null);
  const [dTitle, setDTitle] = useState('');
  const [dMessage, setDMessage] = useState('');
  const [dFooter, setDFooter] = useState('');
  const [dShowQr, setDShowQr] = useState(true);

  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const ev = eventQuery.data;

  useEffect(() => {
    if (!ev) return;
    setThemeId(ev.themeId || 'emerald-gold');
    setPalette(sanitizeOverrides(ev.palette));
    setHexDraft(null);
    setTemplate(cardTemplateOf(ev.cardContent));
    const d = ev.cardContent?.design;
    setDTitle(pick(d?.title, locale) ?? '');
    setDMessage(pick(d?.message, locale) ?? '');
    setDFooter(pick(d?.footer, locale) ?? '');
    setDShowQr(d?.showQr !== false);
    setDBackground(d?.background);
    setDColors(d?.colors ?? {});
    setOrnamentDraft(null);
  }, [ev, locale]);

  const basePalette = themePalette(themeId);
  const resolvedPalette = resolvePalette(themeId, palette);
  const contrastIssues = paletteContrastIssues(resolvedPalette);
  const customColorCount = PALETTE_KEYS.filter((k) => Boolean(palette[k])).length;

  const setPaletteKey = (k: PaletteKey, hex: string) => {
    if (hex === basePalette[k]) {
      const next = { ...palette };
      delete next[k];
      setPalette(next);
    } else {
      setPalette({ ...palette, [k]: hex });
    }
  };

  const pickBgPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    try {
      const manipulated = await ImageManipulator.manipulate(asset.uri)
        .resize({ width: Math.min(800, asset.width || 800) })
        .renderAsync();
      const out = await manipulated.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.72,
        base64: true,
      });
      if (out.base64) {
        setDBackground((prev) => ({
          type: 'image',
          imageUrl: `data:image/jpeg;base64,${out.base64}`,
          overlayColor: prev?.overlayColor ?? resolvedPalette.surface,
          overlayOpacity: prev?.overlayOpacity ?? 72,
        }));
      }
    } catch {
      setMsg({ tone: 'danger', text: t('states.errorBody') });
    }
  };

  const saveDesign = async () => {
    if (contrastIssues.length > 0) return;
    setSaving(true);
    setMsg(null);
    try {
      const nextDesign = { ...(ev?.cardContent?.design ?? {}) };
      delete nextDesign.background;
      delete nextDesign.colors;
      const cleanColors = Object.fromEntries(
        Object.entries(dColors).filter(([, v]) => Boolean(v)),
      ) as CardTemplateColors;
      await updateEvent.mutateAsync({
        themeId,
        palette,
        cardContent: {
          ...(ev?.cardContent ?? {}),
          design: {
            ...nextDesign,
            template,
            title: { ...ev?.cardContent?.design?.title, [locale]: dTitle.trim() },
            message: { ...ev?.cardContent?.design?.message, [locale]: dMessage.trim() },
            footer: { ...ev?.cardContent?.design?.footer, [locale]: dFooter.trim() },
            showQr: dShowQr,
            ...(dBackground ? { background: dBackground } : {}),
            ...(Object.keys(cleanColors).length ? { colors: cleanColors } : {}),
          },
        },
      });
      setMsg({ tone: 'success', text: t('cards.saved') });
    } catch {
      setMsg({ tone: 'danger', text: t('states.errorBody') });
    } finally {
      setSaving(false);
    }
  };

  const make = async (o: Layout) => {
    setBusy(o.label);
    setMsg(null);
    try {
      const blob = await getRepository().requestCardsPdf(id, {
        format: o.format,
        layout: o.layout,
      });
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'harusi-cards.pdf';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } else {
        const uri = `${FileSystem.cacheDirectory}harusi-${o.layout}-${Date.now()}.pdf`;
        await FileSystem.writeAsStringAsync(uri, await blobToBase64(blob), {
          encoding: FileSystem.EncodingType.Base64,
        });
        if (await Sharing.isAvailableAsync())
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
      }
      setMsg({ tone: 'success', text: t('mobile.cardsDone') });
    } catch {
      setMsg({ tone: 'danger', text: t('states.errorBody') });
    } finally {
      setBusy(null);
    }
  };

  const opts: Layout[] = [
    { format: 'A6', layout: 'test-sheet', label: t('mobile.cardsTest') },
    { format: 'A6', layout: 'single', label: t('mobile.cardsA6') },
    { format: 'A5', layout: 'single', label: t('mobile.cardsA5') },
    { format: 'A6', layout: 'a4-4up', label: t('mobile.cardsA4') },
  ];

  const cleanColorsForPreview = Object.fromEntries(
    Object.entries(dColors).filter(([, v]) => Boolean(v)),
  );
  const previewParams = new URLSearchParams({
    preview: '1',
    template,
    theme: themeId,
    ...(Object.keys(palette).length ? { palette: JSON.stringify(palette) } : {}),
    ...(Object.keys(cleanColorsForPreview).length
      ? { colors: JSON.stringify(cleanColorsForPreview) }
      : {}),
    ...(dBackground && dBackground.type !== 'image' ? { bg: JSON.stringify(dBackground) } : {}),
    partnerA: ev?.partnerA ?? 'Asha',
    ...(ev?.partnerB ? { partnerB: ev.partnerB } : {}),
    eventKind: ev?.eventKind ?? 'Harusi',
    date: ev?.dateStart ?? '',
    venue: ev?.venueName ?? '',
    ...(dTitle ? { title: dTitle } : {}),
    ...(dMessage ? { message: dMessage } : {}),
    ...(dFooter ? { footer: dFooter } : {}),
    ...(dShowQr ? {} : { qr: '0' }),
    seats: '2',
    locale,
  });

  const previewUrl = `${WEB_URL}/api/card-image?${previewParams.toString()}`;
  const isPhotoBg = dBackground?.type === 'image' && Boolean(dBackground.imageUrl);
  const postBody = JSON.stringify({
    background: dBackground,
    colors: cleanColorsForPreview,
  });

  useEffect(() => {
    if (!isPhotoBg) {
      setPostPreviewUri(null);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(previewUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: postBody,
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const b64 = await blobToBase64(await res.blob());
        if (!ctrl.signal.aborted && b64) setPostPreviewUri(`data:image/png;base64,${b64}`);
      } catch {
        // ignore aborted or transient preview fetches
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [isPhotoBg, previewUrl, postBody]);

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={t('cards.title')} onBack={() => router.back()} />
      <Screen>
        {msg ? <Banner tone={msg.tone} text={msg.text} /> : null}

        {/* Section 1: Live Card Preview */}
        <SectionTitle>{t('cards.design')}</SectionTitle>
        <Txt size={14} color={c.muted}>
          {t('cards.designHint')}
        </Txt>

        <View style={{ alignItems: 'center', marginVertical: spacing.sm }}>
          <View
            style={{
              width: 240,
              height: 352,
              borderRadius: radius.card,
              overflow: 'hidden',
              borderWidth: 3,
              borderColor: c.ink,
              backgroundColor: c.surface,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 4,
            }}
          >
            {eventQuery.isLoading ? (
              <Skeleton height={352} />
            ) : (
              <Image
                source={{ uri: postPreviewUri ?? previewUrl }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            )}
          </View>
        </View>

        {/* Section 2: Template Selection */}
        <SectionTitle>
          {locale === 'sw' ? 'Chagua Kiolezo cha Kadi' : 'Select Card Template'}
        </SectionTitle>
        <View style={{ gap: spacing.sm }}>
          {TEMPLATE_INFO.map((tpl) => {
            const isSelected = template === tpl.id;
            return (
              <Pressable
                key={tpl.id}
                onPress={() => setTemplate(tpl.id)}
                style={{
                  padding: spacing.md,
                  borderRadius: radius.card,
                  borderWidth: 2,
                  borderColor: isSelected ? c.primary : c.border,
                  backgroundColor: isSelected ? `${c.primary}12` : c.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Txt bold size={15} color={isSelected ? c.primary : c.ink}>
                    {t(tpl.labelKey)}
                  </Txt>
                  <Txt size={12} color={c.muted}>
                    {t(tpl.hintKey)}
                  </Txt>
                </View>
                {isSelected ? (
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: c.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name="check" size={14} color={c.onPrimary} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* Section 3: Themes / Colors */}
        <SectionTitle>{t('cards.themes')}</SectionTitle>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {themeIds.map((tid) => {
            const th = themes[tid];
            const isSelected = themeId === tid;
            return (
              <Pressable
                key={tid}
                onPress={() => setThemeId(tid)}
                style={{
                  padding: spacing.sm,
                  borderRadius: radius.card,
                  borderWidth: 2,
                  borderColor: isSelected ? c.primary : c.border,
                  backgroundColor: c.surface,
                  alignItems: 'center',
                  minWidth: 100,
                  gap: 4,
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 24,
                    borderRadius: 6,
                    backgroundColor: th.primary,
                    borderWidth: 1,
                    borderColor: 'rgba(0,0,0,0.1)',
                  }}
                />
                <Txt size={12} bold={isSelected} color={isSelected ? c.primary : c.ink}>
                  {tid.replace('-', ' ')}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Section 3b: Custom Card Colours */}
        <SectionTitle>{t('cards.palette')}</SectionTitle>
        <Txt size={13} color={c.muted}>
          {t('cards.paletteHelp')}
        </Txt>

        {/* 1-Colour Auto-Theme Builder */}
        <View
          style={{
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
            gap: spacing.sm,
          }}
        >
          <Txt size={13} bold>
            {t('cards.autoThemeTitle')}
          </Txt>
          <Txt size={12} color={c.muted}>
            {t('cards.autoThemeHint')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {MOBILE_SWATCH_CHOICES.slice(0, 10).map((hex) => (
              <Pressable
                key={hex}
                onPress={() => {
                  setSeedColor(hex);
                  setSeedDraft(null);
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: hex,
                  borderWidth: seedColor === hex ? 3 : 1,
                  borderColor: seedColor === hex ? c.primary : 'rgba(0,0,0,0.2)',
                }}
              />
            ))}
          </View>
          <Field
            label={t('cards.paletteHex')}
            value={seedDraft ?? seedColor}
            maxLength={7}
            autoCapitalize="characters"
            autoCorrect={false}
            onChangeText={(v) => {
              setSeedDraft(v);
              const n = normalizeHex(v);
              if (n) setSeedColor(n);
            }}
            onBlur={() => setSeedDraft(null)}
          />
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {(['light', 'dark'] as const).map((mode) => (
              <Pressable
                key={mode}
                onPress={() => setSeedMode(mode)}
                style={{
                  flex: 1,
                  paddingVertical: spacing.xs,
                  borderRadius: radius.input,
                  borderWidth: 2,
                  borderColor: seedMode === mode ? c.primary : c.border,
                  backgroundColor: seedMode === mode ? `${c.primary}12` : c.surface,
                  alignItems: 'center',
                }}
              >
                <Txt
                  size={12}
                  bold={seedMode === mode}
                  color={seedMode === mode ? c.primary : c.ink}
                >
                  {t(mode === 'light' ? 'cards.autoThemeLight' : 'cards.autoThemeDark')}
                </Txt>
              </Pressable>
            ))}
          </View>
          <Button
            variant="secondary"
            label={t('cards.autoThemeApply')}
            onPress={() => {
              setHexDraft(null);
              setPalette(generatePaletteFromColor(seedColor, seedMode));
            }}
          />
        </View>

        {/* Quick colour combinations */}
        <Txt size={13} bold>
          {t('cards.palettePresets')}
        </Txt>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {COLOR_PALETTE_PRESETS.map((preset) => {
            const p = resolvePalette(themeId, preset.overrides);
            const active =
              p.primary === resolvedPalette.primary &&
              p.surface === resolvedPalette.surface &&
              p.accent === resolvedPalette.accent;
            return (
              <Pressable
                key={preset.id}
                onPress={() => {
                  setHexDraft(null);
                  setPalette({ ...preset.overrides });
                }}
                style={{
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  borderRadius: radius.card,
                  borderWidth: 2,
                  borderColor: active ? c.primary : c.border,
                  backgroundColor: c.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.xs,
                }}
              >
                <View style={{ flexDirection: 'row', gap: 3 }}>
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: p.surface,
                      borderWidth: 1,
                      borderColor: 'rgba(0,0,0,0.18)',
                    }}
                  />
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: p.primary,
                    }}
                  />
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: p.accent,
                    }}
                  />
                </View>
                <Txt size={12} bold={active} color={active ? c.primary : c.ink}>
                  {locale === 'sw' ? preset.nameSw : preset.nameEn}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Per-role colour customizer */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.xs }}
        >
          {PALETTE_KEYS.map((k) => {
            const isActive = selectedRole === k;
            const changed = Boolean(palette[k]);
            return (
              <Pressable
                key={k}
                onPress={() => {
                  setSelectedRole(k);
                  setHexDraft(null);
                }}
                style={{
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  borderRadius: radius.input,
                  borderWidth: 2,
                  borderColor: isActive ? c.primary : c.border,
                  backgroundColor: isActive ? `${c.primary}12` : c.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <View
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: resolvedPalette[k],
                    borderWidth: 1,
                    borderColor: 'rgba(0,0,0,0.2)',
                  }}
                />
                <Txt size={12} bold={isActive} color={isActive ? c.primary : c.ink}>
                  {t(`cards.swatch.${k}`)}
                  {changed ? ' ●' : ''}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
            gap: spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {MOBILE_SWATCH_CHOICES.map((hex) => {
              const selected = resolvedPalette[selectedRole] === hex;
              return (
                <Pressable
                  key={hex}
                  onPress={() => {
                    setHexDraft(null);
                    setPaletteKey(selectedRole, hex);
                  }}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: hex,
                    borderWidth: selected ? 3 : 1,
                    borderColor: selected ? c.primary : 'rgba(0,0,0,0.2)',
                  }}
                />
              );
            })}
          </View>

          <Field
            label={`${t(`cards.swatch.${selectedRole}`)} — ${t('cards.paletteHex')}`}
            value={hexDraft ?? resolvedPalette[selectedRole]}
            maxLength={7}
            autoCapitalize="characters"
            autoCorrect={false}
            onChangeText={(v) => {
              setHexDraft(v);
              const normalized = normalizeHex(v);
              if (normalized) setPaletteKey(selectedRole, normalized);
            }}
            onBlur={() => setHexDraft(null)}
            error={
              hexDraft !== null && normalizeHex(hexDraft) === null
                ? t('cards.paletteHexInvalid')
                : null
            }
          />

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {palette[selectedRole] ? (
              <Button
                variant="secondary"
                label={t('cards.paletteReset')}
                onPress={() => {
                  setHexDraft(null);
                  setPaletteKey(selectedRole, basePalette[selectedRole]);
                }}
              />
            ) : null}
            {customColorCount > 0 ? (
              <Button
                variant="ghost"
                label={t('cards.paletteResetAll')}
                onPress={() => {
                  setHexDraft(null);
                  setPalette({});
                }}
              />
            ) : null}
          </View>
        </View>

        {contrastIssues.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <Banner tone="danger" text={t('cards.paletteUnreadable')} />
            <Button
              variant="secondary"
              label={t('cards.paletteAutoFix')}
              onPress={() => {
                setHexDraft(null);
                setPalette(autoFixPaletteContrast(themeId, palette));
              }}
            />
          </View>
        ) : (
          <Txt size={13} color={c.success}>
            ✔ {t('cards.paletteReadable')}
          </Txt>
        )}

        {/* Section 3c: Custom Background (any template) */}
        <SectionTitle>{t('cards.templateBgTitle')}</SectionTitle>
        <Txt size={13} color={c.muted}>
          {t('cards.templateBgHint')}
        </Txt>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {(
            [
              { id: 'default', label: t('cards.bgDefault') },
              { id: 'color', label: t('cards.bgSolid') },
              { id: 'gradient', label: t('cards.bgGradient') },
              { id: 'image', label: t('cards.bgPhoto') },
            ] as const
          ).map((tab) => {
            const active = tab.id === 'default' ? !dBackground : dBackground?.type === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => {
                  if (tab.id === 'default') setDBackground(undefined);
                  else if (tab.id === 'color')
                    setDBackground({
                      type: 'color',
                      color: dBackground?.color || resolvedPalette.surface,
                    });
                  else if (tab.id === 'gradient')
                    setDBackground({
                      type: 'gradient',
                      gradient:
                        dBackground?.gradient || buildLinearGradient(gradFrom, gradTo, gradAngle),
                    });
                  else
                    setDBackground({
                      type: 'image',
                      imageUrl: dBackground?.imageUrl || '',
                      overlayColor: dBackground?.overlayColor || resolvedPalette.surface,
                      overlayOpacity: dBackground?.overlayOpacity ?? 72,
                    });
                }}
                style={{
                  flex: 1,
                  paddingVertical: spacing.sm,
                  borderRadius: radius.input,
                  borderWidth: 2,
                  borderColor: active ? c.primary : c.border,
                  backgroundColor: active ? `${c.primary}12` : c.surface,
                  alignItems: 'center',
                }}
              >
                <Txt size={12} bold={active} color={active ? c.primary : c.ink}>
                  {tab.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        {dBackground?.type === 'color' ? (
          <View
            style={{
              padding: spacing.md,
              borderRadius: radius.card,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              gap: spacing.sm,
            }}
          >
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {MOBILE_SWATCH_CHOICES.map((hex) => (
                <Pressable
                  key={hex}
                  onPress={() => setDBackground({ type: 'color', color: hex })}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: hex,
                    borderWidth: dBackground.color === hex ? 3 : 1,
                    borderColor: dBackground.color === hex ? c.primary : 'rgba(0,0,0,0.2)',
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}

        {dBackground?.type === 'gradient' ? (
          <View
            style={{
              padding: spacing.md,
              borderRadius: radius.card,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              gap: spacing.sm,
            }}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs }}
            >
              {CARD_GRADIENT_PRESETS.map((g) => {
                const active = dBackground.gradient === g.value;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      setGradFrom(g.from);
                      setGradTo(g.to);
                      setGradAngle(g.angle);
                      setDBackground({ type: 'gradient', gradient: g.value });
                    }}
                    style={{
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.xs,
                      borderRadius: radius.input,
                      borderWidth: 2,
                      borderColor: active ? c.primary : c.border,
                      backgroundColor: active ? `${c.primary}12` : c.surface,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 8,
                        backgroundColor: g.from,
                        borderWidth: 1,
                        borderColor: 'rgba(0,0,0,0.2)',
                      }}
                    />
                    <Txt size={12} bold={active} color={active ? c.primary : c.ink}>
                      {locale === 'sw' ? g.nameSw : g.nameEn}
                    </Txt>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Txt size={12} bold>
              {t('cards.bgGradStart')}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {MOBILE_SWATCH_CHOICES.slice(0, 12).map((hex) => (
                <Pressable
                  key={`gf-${hex}`}
                  onPress={() => {
                    setGradFrom(hex);
                    setDBackground({
                      type: 'gradient',
                      gradient: buildLinearGradient(hex, gradTo, gradAngle),
                    });
                  }}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: hex,
                    borderWidth: gradFrom === hex ? 3 : 1,
                    borderColor: gradFrom === hex ? c.primary : 'rgba(0,0,0,0.2)',
                  }}
                />
              ))}
            </View>
            <Txt size={12} bold>
              {t('cards.bgGradEnd')}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {MOBILE_SWATCH_CHOICES.slice(0, 12).map((hex) => (
                <Pressable
                  key={`gt-${hex}`}
                  onPress={() => {
                    setGradTo(hex);
                    setDBackground({
                      type: 'gradient',
                      gradient: buildLinearGradient(gradFrom, hex, gradAngle),
                    });
                  }}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: hex,
                    borderWidth: gradTo === hex ? 3 : 1,
                    borderColor: gradTo === hex ? c.primary : 'rgba(0,0,0,0.2)',
                  }}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              {[135, 160, 180, 90].map((angle) => (
                <Pressable
                  key={angle}
                  onPress={() => {
                    setGradAngle(angle);
                    setDBackground({
                      type: 'gradient',
                      gradient: buildLinearGradient(gradFrom, gradTo, angle),
                    });
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: spacing.xs,
                    borderRadius: radius.input,
                    borderWidth: 1,
                    borderColor: gradAngle === angle ? c.primary : c.border,
                    alignItems: 'center',
                  }}
                >
                  <Txt size={12} bold={gradAngle === angle}>
                    {angle}°
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {dBackground?.type === 'image' ? (
          <View
            style={{
              padding: spacing.md,
              borderRadius: radius.card,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              gap: spacing.sm,
            }}
          >
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button variant="secondary" label={t('cards.bgUploadPhoto')} onPress={pickBgPhoto} />
              {dBackground.imageUrl ? (
                <Button
                  variant="ghost"
                  label={t('cards.bgRemovePhoto')}
                  onPress={() => setDBackground(undefined)}
                />
              ) : null}
            </View>
            <Txt size={12} bold>
              {t('cards.bgOverlayTint')}
            </Txt>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              {[
                '#FFFFFF',
                '#FAF7F2',
                '#0A0A07',
                resolvedPalette.surface,
                resolvedPalette.primary,
              ].map((hex) => (
                <Pressable
                  key={`ot-${hex}`}
                  onPress={() =>
                    setDBackground((prev) => ({
                      type: 'image',
                      imageUrl: prev?.imageUrl || '',
                      overlayColor: hex,
                      overlayOpacity: prev?.overlayOpacity ?? 72,
                    }))
                  }
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: hex,
                    borderWidth: dBackground.overlayColor === hex ? 3 : 1,
                    borderColor: dBackground.overlayColor === hex ? c.primary : 'rgba(0,0,0,0.2)',
                  }}
                />
              ))}
            </View>
            <Txt size={12} bold>
              {t('cards.bgOverlayStrength')}
            </Txt>
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              {[25, 45, 65, 80].map((op) => (
                <Pressable
                  key={op}
                  onPress={() =>
                    setDBackground((prev) => ({
                      type: 'image',
                      imageUrl: prev?.imageUrl || '',
                      overlayColor: prev?.overlayColor ?? resolvedPalette.surface,
                      overlayOpacity: op,
                    }))
                  }
                  style={{
                    flex: 1,
                    paddingVertical: spacing.xs,
                    borderRadius: radius.input,
                    borderWidth: 1,
                    borderColor: (dBackground.overlayOpacity ?? 72) === op ? c.primary : c.border,
                    alignItems: 'center',
                  }}
                >
                  <Txt size={12} bold={(dBackground.overlayOpacity ?? 72) === op}>
                    {op}%
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Section 3d: Separate Ornament & Couple-Name Colours */}
        <SectionTitle>{t('cards.ornamentColorsTitle')}</SectionTitle>
        <Txt size={13} color={c.muted}>
          {t('cards.ornamentColorsHint')}
        </Txt>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.xs }}
        >
          {ORNAMENT_ROLES.map((r) => {
            const active = ornamentRole === r.key;
            const currentHex =
              dColors[r.key] ??
              (r.key === 'names'
                ? resolvedPalette.ink
                : r.key === 'ornament'
                  ? resolvedPalette.primary
                  : r.key === 'ornamentAccent'
                    ? resolvedPalette.accent
                    : resolvedPalette.pattern);
            return (
              <Pressable
                key={r.key}
                onPress={() => {
                  setOrnamentRole(r.key);
                  setOrnamentDraft(null);
                }}
                style={{
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  borderRadius: radius.input,
                  borderWidth: 2,
                  borderColor: active ? c.primary : c.border,
                  backgroundColor: active ? `${c.primary}12` : c.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <View
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: currentHex,
                    borderWidth: 1,
                    borderColor: 'rgba(0,0,0,0.2)',
                  }}
                />
                <Txt size={12} bold={active} color={active ? c.primary : c.ink}>
                  {t(r.labelKey)}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
            gap: spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {MOBILE_SWATCH_CHOICES.map((hex) => (
              <Pressable
                key={`oc-${hex}`}
                onPress={() => {
                  setOrnamentDraft(null);
                  setDColors((prev) => ({ ...prev, [ornamentRole]: hex }));
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: hex,
                  borderWidth: dColors[ornamentRole] === hex ? 3 : 1,
                  borderColor: dColors[ornamentRole] === hex ? c.primary : 'rgba(0,0,0,0.2)',
                }}
              />
            ))}
          </View>
          <Field
            label={`${t(ORNAMENT_ROLES.find((r) => r.key === ornamentRole)!.labelKey)} — ${t('cards.paletteHex')}`}
            value={
              ornamentDraft ??
              dColors[ornamentRole] ??
              (ornamentRole === 'names'
                ? resolvedPalette.ink
                : ornamentRole === 'ornament'
                  ? resolvedPalette.primary
                  : ornamentRole === 'ornamentAccent'
                    ? resolvedPalette.accent
                    : resolvedPalette.pattern)
            }
            maxLength={7}
            autoCapitalize="characters"
            autoCorrect={false}
            onChangeText={(v) => {
              setOrnamentDraft(v);
              const n = normalizeHex(v);
              if (n) setDColors((prev) => ({ ...prev, [ornamentRole]: n }));
            }}
            onBlur={() => setOrnamentDraft(null)}
          />
          {dColors[ornamentRole] ? (
            <Button
              variant="ghost"
              label={t('cards.colorAuto')}
              onPress={() => {
                setOrnamentDraft(null);
                setDColors((prev) => {
                  const next = { ...prev };
                  delete next[ornamentRole];
                  return next;
                });
              }}
            />
          ) : null}
        </View>

        {/* Section 4: Card Text Customization */}
        <SectionTitle>{locale === 'sw' ? 'Maandishi ya Kadi' : 'Card Custom Text'}</SectionTitle>
        <Field
          label={t('cards.designTitle')}
          hint={t('cards.designTitleHint')}
          value={dTitle}
          onChangeText={setDTitle}
        />
        <Field
          label={t('cards.designMessage')}
          hint={t('cards.designMessageHint')}
          value={dMessage}
          onChangeText={setDMessage}
        />
        <Field
          label={t('cards.designFooter')}
          hint={t('cards.designFooterHint')}
          value={dFooter}
          onChangeText={setDFooter}
        />

        {/* QR Code Toggle */}
        <Pressable
          onPress={() => setDShowQr(!dShowQr)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.sm,
          }}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              borderWidth: 2,
              borderColor: dShowQr ? c.primary : c.border,
              backgroundColor: dShowQr ? c.primary : c.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {dShowQr ? <Icon name="check" size={14} color={c.onPrimary} /> : null}
          </View>
          <Txt size={14} color={c.ink}>
            {t('cards.designShowQr')}
          </Txt>
        </Pressable>

        {/* Save Button */}
        <Button
          label={t('common.save')}
          loading={saving}
          disabled={saving || eventQuery.isLoading || contrastIssues.length > 0}
          onPress={saveDesign}
        />

        {/* Section 5: Printable Cards PDF */}
        <SectionTitle>{t('mobile.cardsTitle')}</SectionTitle>
        <Txt size={14} color={c.muted}>
          {t('mobile.cardsHelp')}
        </Txt>
        {opts.map((o, i) => (
          <Button
            key={o.label}
            variant={i === 0 ? 'secondary' : 'secondary'}
            label={o.label}
            loading={busy === o.label}
            disabled={!!busy}
            onPress={() => make(o)}
          />
        ))}
      </Screen>
    </View>
  );
}
