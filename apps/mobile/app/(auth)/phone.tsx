import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { isRepositoryError } from '@harusi/api-client';
import { countryOfE164, SIGN_IN_COUNTRIES, type Country } from '@harusi/schemas/country';
import { getRepository } from '../../src/lib/repo';
import { parsePhone } from '../../src/lib/country';
import {
  FirebasePhoneError,
  hasFirebaseAuth,
  loadAuthConfig,
  resetAuthConfigCache,
  startPhoneSignIn,
} from '../../src/lib/firebase-phone';
import { useLocale, useT } from '../../src/lib/i18n';
import { Banner, Button, Chip, Field, Screen, Txt } from '../../src/ui/kit';

export default function Phone() {
  const t = useT();
  const { locale } = useLocale();
  const [raw, setRaw] = useState('');
  const [country, setCountry] = useState<Country | 'OTHER'>('TZ');
  const [anyCountry, setAnyCountry] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void Promise.all([loadAuthConfig(), hasFirebaseAuth()]).then(([cfg, fbAvailable]) => {
      if (cfg.otpProvider === 'firebase' && cfg.anyCountry && fbAvailable) {
        setAnyCountry(true);
      }
    });
  }, []);

  const submit = async () => {
    const trimmed = raw.trim();
    const rawInput =
      country === 'OTHER' && trimmed && !trimmed.startsWith('+') && !trimmed.startsWith('00')
        ? `+${trimmed}`
        : raw;
    const p = anyCountry
      ? parsePhone(rawInput, country === 'OTHER' ? 'TZ' : country, SIGN_IN_COUNTRIES, true)
      : parsePhone(raw, country as Country, SIGN_IN_COUNTRIES);
    if (!p.ok) return setError(t(`validation.phone.${p.error}`));
    setError(null);
    setBusy(true);
    try {
      // Firebase Phone Auth or our own SMS code, as the API says (ADR 048).
      // Firebase may refuse to send; our own SMS code then goes instead and our API checks it.
      let firebase = false;
      const cfg = await loadAuthConfig();
      const dialCountry = countryOfE164(p.e164);
      // Tanzanian numbers (the API's `smsCountries`) get our own SMS code through NextSMS.
      const ownSms =
        cfg.otpProvider === 'firebase' &&
        !!dialCountry &&
        (cfg.smsCountries ?? []).includes(dialCountry);
      if (cfg.otpProvider === 'firebase' && !ownSms) {
        firebase = (await startPhoneSignIn(p.e164, locale)) === 'firebase';
      } else {
        try {
          await getRepository().requestOtp(p.e164, { language: locale });
        } catch (err) {
          // If auth config was stale/fallback 'sms' while API is on 'firebase', switch automatically.
          if (isRepositoryError(err) && err.code === 'conflict') {
            resetAuthConfigCache();
            firebase = (await startPhoneSignIn(p.e164, locale)) === 'firebase';
          } else {
            throw err;
          }
        }
      }
      router.push({
        pathname: '/otp',
        params: { phone: p.e164, ...(firebase ? { via: 'firebase' } : {}) },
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
        onChangeText={setRaw}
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
