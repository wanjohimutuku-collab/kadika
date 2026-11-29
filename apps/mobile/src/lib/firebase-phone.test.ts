import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as FirebasePhoneMod from './firebase-phone';

const repo = {
  getAuthConfig: vi.fn(),
  startFirebaseSignIn: vi.fn(),
  requestOtp: vi.fn(),
};

const getAuth = vi.fn();
const setLanguageCode = vi.fn();
const signInWithPhoneNumber = vi.fn();
const signOut = vi.fn();
const onAuthStateChanged = vi.fn();

vi.mock('./repo', () => ({ getRepository: () => repo }));
vi.mock('@react-native-firebase/auth', () => ({
  getAuth: (...a: unknown[]) => getAuth(...a),
  setLanguageCode: (...a: unknown[]) => setLanguageCode(...a),
  signInWithPhoneNumber: (...a: unknown[]) => signInWithPhoneNumber(...a),
  signOut: (...a: unknown[]) => signOut(...a),
  onAuthStateChanged: (...a: unknown[]) => onAuthStateChanged(...a),
}));

const PHONE = '+255712480001';

let modPromise: Promise<typeof FirebasePhoneMod> | undefined;
const loadMod = () => (modPromise ??= import('./firebase-phone'));

beforeEach(async () => {
  vi.clearAllMocks();
  getAuth.mockReset();
  setLanguageCode.mockReset();
  signInWithPhoneNumber.mockReset();
  repo.getAuthConfig.mockReset();
  repo.startFirebaseSignIn.mockReset();
  repo.requestOtp.mockReset();

  getAuth.mockReturnValue({ app: 'native-firebase' });
  setLanguageCode.mockResolvedValue(undefined);
  repo.getAuthConfig.mockResolvedValue({
    otpProvider: 'firebase',
    firebase: { projectId: 'p', apiKey: 'k', authDomain: 'p.firebaseapp.com', appId: 'a' },
    smsCountries: [],
  });
  repo.startFirebaseSignIn.mockResolvedValue({ phone: PHONE });
  repo.requestOtp.mockResolvedValue({ resendAfterSeconds: 30 });
  (await loadMod()).resetAuthConfigCache();
});

describe('Firebase-only phone sign-in for mobile', () => {
  it('uses Firebase Phone Auth and never calls requestOtp', async () => {
    const { startPhoneSignIn } = await loadMod();
    signInWithPhoneNumber.mockResolvedValue({ confirm: vi.fn() });
    expect(await startPhoneSignIn(PHONE, 'sw')).toBe('firebase');
    expect(repo.startFirebaseSignIn).toHaveBeenCalledWith(PHONE);
    expect(signInWithPhoneNumber).toHaveBeenCalledWith(
      { app: 'native-firebase' },
      PHONE,
      undefined,
      false,
    );
    expect(repo.requestOtp).not.toHaveBeenCalled();
  });

  it('throws update_app without falling back to SMS when native Firebase is missing', async () => {
    getAuth.mockImplementation(() => {
      throw new Error('No Firebase App');
    });
    const { startPhoneSignIn, FirebasePhoneError } = await loadMod();
    const err = await startPhoneSignIn(PHONE, 'sw').catch((e) => e);
    expect(err).toBeInstanceOf(FirebasePhoneError);
    expect(err).toMatchObject({ reason: 'update_app' });
    expect(repo.requestOtp).not.toHaveBeenCalled();
  });

  it('maps Firebase errors without falling back to SMS', async () => {
    const { startPhoneSignIn, FirebasePhoneError } = await loadMod();
    for (const [code, reason] of [
      ['auth/error-code:-39', 'undeliverable'],
      ['auth/too-many-requests', 'too_many'],
      ['auth/invalid-phone-number', 'invalid_phone'],
      ['auth/invalid-app-credential', 'blocked'],
      ['auth/unknown', 'failed'],
    ] as const) {
      signInWithPhoneNumber.mockRejectedValueOnce({ code });
      const err = await startPhoneSignIn(PHONE, 'sw').catch((e) => e);
      expect(err).toBeInstanceOf(FirebasePhoneError);
      expect(err).toMatchObject({ reason });
      expect(repo.requestOtp).not.toHaveBeenCalled();
    }
  });

  it('rejects loadAuthConfig on error instead of falling back to sms', async () => {
    repo.getAuthConfig.mockRejectedValueOnce(new Error('network error'));
    const { loadAuthConfig } = await loadMod();
    await expect(loadAuthConfig()).rejects.toThrow('network error');
  });
});
