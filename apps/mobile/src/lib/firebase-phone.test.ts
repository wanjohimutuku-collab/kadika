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
    smsCountries: ['TZ'],
  });
  repo.startFirebaseSignIn.mockResolvedValue({ phone: PHONE });
  repo.requestOtp.mockResolvedValue({ resendAfterSeconds: 30 });
  (await loadMod()).resetAuthConfigCache();
});

describe('mobile phone sign-in with NextSMS fallback (ADR 048 / 061)', () => {
  it('uses Firebase Phone Auth when native Firebase succeeds', async () => {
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

  it('falls back to our own SMS code when native Firebase is unavailable', async () => {
    getAuth.mockImplementation(() => {
      throw new Error('No Firebase App');
    });
    const { startPhoneSignIn } = await loadMod();
    expect(await startPhoneSignIn(PHONE, 'sw')).toBe('sms');
    expect(repo.requestOtp).toHaveBeenCalledWith(PHONE, { fallback: true, language: 'sw' });
  });

  it('falls back to our own SMS code when Firebase refuses, except on invalid_phone', async () => {
    const { startPhoneSignIn, FirebasePhoneError } = await loadMod();
    signInWithPhoneNumber.mockRejectedValueOnce({ code: 'auth/error-code:-39' });
    expect(await startPhoneSignIn(PHONE, 'en')).toBe('sms');
    expect(repo.requestOtp).toHaveBeenCalledWith(PHONE, { fallback: true, language: 'en' });

    signInWithPhoneNumber.mockRejectedValueOnce({ code: 'auth/invalid-phone-number' });
    const err = await startPhoneSignIn(PHONE, 'sw').catch((e) => e);
    expect(err).toBeInstanceOf(FirebasePhoneError);
    expect(err).toMatchObject({ reason: 'invalid_phone' });
  });

  it('falls back to sms auth config when getAuthConfig fails', async () => {
    repo.getAuthConfig.mockRejectedValueOnce(new Error('network error'));
    const { loadAuthConfig } = await loadMod();
    expect(await loadAuthConfig()).toEqual({ otpProvider: 'sms' });
  });
});
