import { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { formatPhone } from '@harusi/schemas/phone';
import type { Session } from '@harusi/api-client';
import { getRepository } from '../../src/lib/repo';
import { useSession } from '../../src/lib/session';
import {
  confirmPhoneCode,
  FirebasePhoneError,
  onAutoVerified,
  startPhoneSignIn,
} from '../../src/lib/firebase-phone';
import { useLocale, useT } from '../../src/lib/i18n';
import { Banner, Button, Field, Screen, Txt } from '../../src/ui/kit';
import { OtpField } from '../../src/ui/otp-field';
import { spacing, useColors } from '../../src/lib/theme';

export default function Otp() {
  const t = useT();
  const { phone, via } = useLocalSearchParams<{ phone: string; via?: string }>();
  /** Firebase sent the code (ADR 048): it checks it, then the API trades the ID token. */
  const [firebase, setFirebase] = useState(via === 'firebase');
  const { locale } = useLocale();
  const signingIn = useRef(false);
  const { refresh } = useSession();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [needName, setNeedName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [locked, setLocked] = useState(false);
  const c = useColors();
  const [wait, setWait] = useState(30);
  const lastClip = useRef<string | null>(null);
  const verifyRef = useRef<(value?: string) => Promise<void>>(async () => undefined);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  /** Our session from the SMS code or from a Firebase ID token; one attempt at a time. */
  const complete = async (proof: () => Promise<Session>) => {
    if (signingIn.current) return;
    signingIn.current = true;
    setError(null);
    setBusy(true);
    try {
      const s = await proof();
      if (!s.user.name?.trim() || s.user.name === s.user.phoneE164) return setNeedName(true);
      setVerified(true);
      await refresh();
      router.replace('/events');
    } catch (e) {
      const err = e as { code?: string; details?: { attemptsLeft?: number } };
      const reason = e instanceof FirebasePhoneError ? e.reason : null;
      setVerified(false);
      setCode('');
      setLocked(err.code === 'locked');
      setError(
        reason === 'wrong_code'
          ? t('auth.wrongCodeRetry')
          : reason === 'expired'
            ? t('auth.codeExpired')
            : reason === 'too_many'
              ? t('auth.tooManyRequests')
              : reason
                ? t('states.errorBody')
                : err.code === 'locked' || err.code === 'rate_limited'
                  ? t('auth.rateLimited', { seconds: 60 })
                  : err.code === 'offline'
                    ? t('states.offlineBanner')
                    : t('auth.wrongCode', { attempts: err.details?.attemptsLeft ?? 4 }),
      );
    } finally {
      signingIn.current = false;
      setBusy(false);
    }
  };

  const verify = async (value = code) => {
    if (!/^\d{6}$/.test(value)) return setError(t('validation.otp.invalid'));
    await complete(async () =>
      firebase
        ? getRepository().signInWithFirebase(await confirmPhoneCode(value))
        : getRepository().verifyOtp(phone!, value),
    );
  };
  verifyRef.current = verify;

  // Android may verify the number without the code being typed (Firebase only).
  useEffect(() => {
    if (!firebase) return;
    let stop: (() => void) | undefined;
    let gone = false;
    void onAutoVerified((idToken) => {
      void complete(() => getRepository().signInWithFirebase(idToken));
    }).then((unsubscribe) => (gone ? unsubscribe() : (stop = unsubscribe)));
    return () => {
      gone = true;
      stop?.();
    };
  }, [firebase]);

  const saveName = async () => {
    if (name.trim().length < 2) return setError(t('validation.name.too_short'));
    setBusy(true);
    try {
      await getRepository().updateProfile({ name: name.trim() });
      await refresh();
      router.replace('/events');
    } catch {
      setError(t('states.errorBody'));
    } finally {
      setBusy(false);
    }
  };

  // Auto-populate OTP from clipboard when returning from Messages/SMS app.
  useEffect(() => {
    const checkClipboard = async () => {
      if (signingIn.current || needName) return;
      try {
        const text = (await Clipboard.getStringAsync()).trim();
        if (!text || text === lastClip.current) return;
        const m = /^\s*(\d{6})\s*$/.exec(text) ?? /\b(\d{6})\b/.exec(text);
        if (!m) return;
        const otp = m[1]!;
        lastClip.current = text;
        setCode(otp);
        void verifyRef.current(otp);
      } catch {
        // clipboard unavailable
      }
    };
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void checkClipboard();
    });
    return () => sub.remove();
  }, [needName]);

  if (needName)
    return (
      <Screen footer={<Button label={t('auth.continue')} loading={busy} onPress={saveName} />}>
        <Txt size={24} bold>
          {t('auth.nameTitle')}
        </Txt>
        <Field
          label={t('auth.nameLabel')}
          value={name}
          onChangeText={setName}
          autoComplete="name"
          error={error}
        />
      </Screen>
    );

  const resend = async () => {
    setError(null);
    try {
      if (firebase) {
        const viaRes = await startPhoneSignIn(phone!, locale, true);
        setFirebase(viaRes === 'firebase');
      } else {
        // Our own SMS code: the SMS flow, or Firebase refused earlier (fallback, else the API
        // answers use_firebase); the flag changes nothing in the SMS flow.
        await getRepository().requestOtp(phone!, { fallback: true, language: locale });
      }
      setWait(30);
      setLocked(false);
    } catch (e) {
      const err = e as { code?: string; details?: { retryAfterSeconds?: number } };
      const reason = e instanceof FirebasePhoneError ? e.reason : null;
      setError(
        reason === 'too_many'
          ? t('auth.tooManyRequests')
          : err.code === 'rate_limited' || err.code === 'locked'
            ? t('auth.rateLimited', { seconds: err.details?.retryAfterSeconds ?? 30 })
            : err.code === 'offline'
              ? t('states.offlineBanner')
              : t('states.errorBody'),
      );
    }
  };

  const status = verified ? 'success' : busy ? 'busy' : error ? 'error' : 'idle';
  const away = status === 'busy' || status === 'success';

  return (
    <Screen
      footer={
        <Button
          label={verified ? t('auth.otpVerified') : busy ? t('auth.verifying') : t('auth.verify')}
          loading={busy}
          onPress={() => void verify()}
        />
      }
    >
      <View>
        {/* Holds the resting height, so a shorter "Confirming…" does not pull the boxes up. */}
        <View aria-hidden style={{ opacity: 0 }}>
          <Txt size={24} bold>
            {t('auth.otpTitle')}
          </Txt>
        </View>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <Txt size={24} bold color={verified ? c.success : undefined}>
            {verified ? t('auth.otpVerified') : busy ? t('auth.verifying') : t('auth.otpTitle')}
          </Txt>
        </View>
      </View>
      <Txt>{t('auth.otpSent', { phone: formatPhone(phone ?? '', 'TZ') })}</Txt>
      <OtpField
        label={t('auth.otpLabel')}
        value={code}
        status={status}
        error={error}
        locked={locked}
        announcement={verified ? t('auth.otpVerified') : busy ? t('auth.verifying') : error}
        onChange={(next) => {
          setError(null);
          setCode(next);
          // Checks itself on the sixth digit, typed, pasted, or filled from the SMS.
          if (next.length === 6 && next !== code) void verify(next);
        }}
      />
      <View
        pointerEvents={away ? 'none' : 'auto'}
        style={{ gap: spacing.md, opacity: away ? 0 : 1 }}
      >
        <Button
          variant="ghost"
          label={wait > 0 ? t('auth.resendIn', { seconds: wait }) : t('auth.resend')}
          disabled={wait > 0}
          onPress={resend}
        />
        <Button variant="ghost" label={t('auth.changePhone')} onPress={() => router.back()} />
        <Banner text={t('auth.trust')} />
      </View>
    </Screen>
  );
}
