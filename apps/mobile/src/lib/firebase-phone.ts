import { isRepositoryError, type AuthConfig } from '@harusi/api-client';
import type * as FirebaseAuth from '@react-native-firebase/auth';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { getRepository } from './repo';

/**
 * Firebase Phone Auth for sign-in (ADR 048), through React Native Firebase. The API decides the flow
 * (`GET /v1/auth/config`). The native part needs a build made with google-services.json (app.config.js);
 * a build without it, or Expo Go, cannot send Firebase codes and asks for an update instead.
 */

export type PhoneSignInError =
  | 'invalid_phone'
  | 'wrong_code'
  | 'expired'
  | 'too_many'
  | 'undeliverable'
  | 'blocked'
  | 'update_app'
  | 'failed';

export class FirebasePhoneError extends Error {
  constructor(readonly reason: PhoneSignInError) {
    super(reason);
  }
}

type AuthModule = typeof FirebaseAuth;

let config: Promise<AuthConfig> | null = null;
let pending: { phone: string; confirmation: FirebaseAuthTypes.ConfirmationResult } | null = null;
/** One exchange per code, whether the typed code or Android's own verification gets there first. */
let trade: Promise<string> | null = null;

/** Asks the API for the Firebase config; clears the cached promise on error so callers can retry. */
export function loadAuthConfig(): Promise<AuthConfig> {
  config ??= getRepository()
    .getAuthConfig()
    .catch((err) => {
      config = null;
      throw err;
    });
  return config;
}

export function resetAuthConfigCache(): void {
  config = null;
}

/** The module, or null when this build has no Firebase app configured. */
async function firebaseAuth(): Promise<AuthModule | null> {
  try {
    const mod = await import('@react-native-firebase/auth');
    mod.getAuth(); // throws without the native Firebase app
    return mod;
  } catch {
    return null;
  }
}

export async function hasFirebaseAuth(): Promise<boolean> {
  return (await firebaseAuth()) !== null;
}

function reasonOf(err: unknown): PhoneSignInError {
  const code = (err as { code?: string } | null)?.code ?? '';
  if (code === 'auth/invalid-phone-number' || code === 'auth/missing-phone-number')
    return 'invalid_phone';
  if (code === 'auth/invalid-verification-code' || code === 'auth/missing-verification-code')
    return 'wrong_code';
  if (code === 'auth/code-expired' || code === 'auth/session-expired') return 'expired';
  if (code === 'auth/too-many-requests' || code === 'auth/quota-exceeded') return 'too_many';
  if (code === 'auth/error-code:-39') return 'undeliverable';
  if (
    code === 'auth/invalid-app-credential' ||
    code === 'auth/missing-recaptcha-token' ||
    code === 'auth/invalid-recaptcha-token' ||
    code === 'auth/captcha-check-failed'
  )
    return 'blocked';
  return 'failed';
}

/**
 * Our API's go-ahead before Firebase texts a code: Firebase codes spend the same per-IP, per-number
 * and hourly budget as our own SMS codes (docs/ops/production-readiness-audit.md, finding 23).
 */
async function allowCode(phone: string): Promise<void> {
  try {
    await getRepository().startFirebaseSignIn(phone);
  } catch (err) {
    if (isRepositoryError(err) && err.code === 'offline') throw err;
    const code = isRepositoryError(err) ? err.code : '';
    throw new FirebasePhoneError(
      code === 'rate_limited' || code === 'locked'
        ? 'too_many'
        : code === 'validation'
          ? 'invalid_phone'
          : 'failed',
    );
  }
}

/**
 * Asks Firebase to text a code to `phone` (E.164), in the app's language. Firebase is the only OTP
 * sender: if this build has no Firebase app configured, or Firebase refuses to send, this throws
 * `FirebasePhoneError` rather than falling back to our own SMS endpoint.
 */
export async function startPhoneSignIn(
  phone: string,
  locale: string,
  resend = false,
): Promise<'firebase'> {
  const mod = await firebaseAuth();
  if (!mod) throw new FirebasePhoneError('update_app');
  await allowCode(phone);
  try {
    const auth = mod.getAuth();
    await mod.setLanguageCode(auth, locale);
    const confirmation = await mod.signInWithPhoneNumber(auth, phone, undefined, resend);
    pending = { phone, confirmation };
    trade = null;
    return 'firebase';
  } catch (err) {
    pending = null;
    throw err instanceof FirebasePhoneError ? err : new FirebasePhoneError(reasonOf(err));
  }
}

/** The Firebase user's ID token; the Firebase session itself is not kept (ours takes over). */
function tradeable(mod: AuthModule, user: FirebaseAuthTypes.User): Promise<string> {
  trade ??= (async () => {
    try {
      const idToken = await user.getIdToken();
      pending = null;
      await mod.signOut(mod.getAuth()).catch(() => undefined);
      return idToken;
    } catch (err) {
      trade = null;
      throw err;
    }
  })();
  return trade;
}

/** Checks the typed code with Firebase and returns the ID token the API trades for a session. */
export async function confirmPhoneCode(code: string): Promise<string> {
  const mod = await firebaseAuth();
  if (!mod || !pending) throw new FirebasePhoneError('expired');
  try {
    const cred = await pending.confirmation.confirm(code);
    // null: Android already verified the number on its own (auto-retrieval)
    const user = cred?.user ?? mod.getAuth().currentUser;
    if (!user) throw new FirebasePhoneError('failed');
    return await tradeable(mod, user);
  } catch (err) {
    throw err instanceof FirebasePhoneError ? err : new FirebasePhoneError(reasonOf(err));
  }
}

/**
 * Android may read the SMS (or verify the number) without the code being typed; Firebase then signs
 * in by itself. `onToken` gets the ID token in that case. Returns the unsubscribe function.
 */
export async function onAutoVerified(onToken: (idToken: string) => void): Promise<() => void> {
  const mod = await firebaseAuth();
  if (!mod) return () => undefined;
  return mod.onAuthStateChanged(mod.getAuth(), (user) => {
    if (user && pending && !trade) void tradeable(mod, user).then(onToken, () => undefined);
  });
}
