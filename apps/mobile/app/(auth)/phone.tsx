import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { SIGN_IN_COUNTRIES, type Country } from '@harusi/schemas/country';
import { parsePhone } from '../../src/lib/country';
import {
  FirebasePhoneError,
  hasFirebaseAuth,
  loadAuthConfig,
  startPhoneSignIn,
} from '../../src/lib/firebase-phone';
import { useLocale, useT } from '../../src/lib/i18n';
import { Banner, Button, Chip, Field, Screen, Txt } from '../../src/ui/kit';

function inferCountry(phone: string, current: Country | 'OTHER'): Country | undefined {
  if (current === 'OTHER') return undefined;
  const raw = phone.replace(/[\s\-().]+/g, '');
  if (!raw) return undefined;
  if (
    /^(?:\+|00)?254/.test(raw) &&
    (raw.startsWith('+') || raw.startsWith('00') || raw.length >= 12)
  ) {
    return current === 'KE' ? undefined : 'KE';
  }
  if (
    /^(?:\+|00)?255/.test(raw) &&
    (raw.startsWith('+') || raw.startsWith('00') || raw.length >= 12)
  ) {
    return current === 'TZ' ? undefined : 'TZ';
  }
  if (raw.startsWith('+') || raw.startsWith('00')) return undefined;
  const national = raw.startsWith('0') ? raw.slice(1) : raw;
  if (current === 'TZ' && /^(?:1[01]|70|72|79)/.test(national)) return 'KE';
  if (current === 'KE' && /^6/.test(national)) return 'TZ';
  return undefined;
}

export default function Phone() {
  const t = useT();
  const { locale } = useLocale();
  const [raw, setRaw] = useState('');
  const [country, setCountry] = useState<Country | 'OTHER'>('TZ');
  const [anyCountry, setAnyCountry] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void Promise.all([loadAuthConfig().catch(() => null), hasFirebaseAuth()]).then(
      ([cfg, fbAvailable]) => {
        if (cfg?.otpProvider === 'firebase' && cfg.anyCountry && fbAvailable) {
          setAnyCountry(true);
        }
      },
    );
  }, []);

  const submit = async () => {
    const effectiveCountry = inferCountry(raw, country) ?? country;
    if (effectiveCountry !== country) setCountry(effectiveCountry);
    const p = anyCountry
      ? parsePhone(
          raw,
          effectiveCountry === 'OTHER' ? 'TZ' : effectiveCountry,
          SIGN_IN_COUNTRIES,
          true,
        )
      : parsePhone(raw, effectiveCountry as Country, SIGN_IN_COUNTRIES);
    if (!p.ok) return setError(t(`validation.phone.${p.error}`));
    setError(null);
    setBusy(true);
    try {
      await startPhoneSignIn(p.e164, locale);
      router.push({
        pathname: '/otp',
        params: { phone: p.e164 },
      });
    } catch (e) {
      const err = e as { code?: string; details?: { retryAfterSeconds?: number } };
      const code = err.code;
      const reason = e instanceof FirebasePhoneError ? e.reason : null;
      setError(
        reason === 'update_app'
          ? t('auth.updateApp')
          : reason === 'invalid_phone'
            ? t('validation.phone.invalid_chars')
            : reason === 'too_many'
              ? t('auth.tooManyRequests')
              : reason === 'undeliverable'
                ? t('auth.smsUndeliverable')
                : reason === 'blocked'
                  ? t('auth.signInBlocked')
                  : code === 'rate_limited' || code === 'locked'
                    ? t('auth.rateLimited', { seconds: err.details?.retryAfterSeconds ?? 30 })
                    : code === 'offline'
                      ? t('states.offlineBanner')
                      : t('states.errorBody'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button label={t('auth.sendCode')} loading={busy} onPress={submit} />}>
      <Txt size={24} bold>
        {t('auth.title')}
      </Txt>
      <Txt>{t('auth.subtitle')}</Txt>
      {/* Kenyan numbers sign in even while the Kenya product is off. */}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {SIGN_IN_COUNTRIES.map((c) => (
          <Chip
            key={c}
            label={t(`common.countries.${c}`)}
            active={country === c}
            onPress={() => setCountry(c)}
          />
        ))}
        {anyCountry ? (
          <Chip
            label={t('common.otherCountry')}
            active={country === 'OTHER'}
            onPress={() => {
              setCountry('OTHER');
              if (!raw.startsWith('+')) setRaw('+');
            }}
          />
        ) : null}
      </View>
      <Field
        label={t('auth.phone')}
        hint={t('auth.phoneHint')}
        value={raw}
        onChangeText={(text) => {
          setRaw(text);
          const inferred = inferCountry(text, country);
          if (inferred) setCountry(inferred);
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        error={error}
        onSubmitEditing={submit}
      />
      <Banner text={t('auth.trust')} />
    </Screen>
  );
}
