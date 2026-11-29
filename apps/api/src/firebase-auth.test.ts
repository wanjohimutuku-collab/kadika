import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose';
import { refreshTokens, users } from '@harusi/db';
import { loadConfig } from './config';
import { api, createTestContext, totpNow, type TestContext } from './testing/test-app';

const PROJECT = 'kadi-sasa-test';
// Firebase for every country here; the Tanzania-by-SMS default has its own test below.
const FIREBASE_ENV = {
  AUTH_OTP_PROVIDER: 'firebase',
  FIREBASE_PROJECT_ID: PROJECT,
  AUTH_SMS_COUNTRIES: 'none',
};

type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
let google: Keys; // stands in for Google's securetoken signing key
let stranger: Keys; // a key Google never published
let jwks: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  google = await generateKeyPair('RS256');
  stranger = await generateKeyPair('RS256');
  jwks = createLocalJWKSet({
    keys: [{ ...(await exportJWK(google.publicKey)), kid: 'g1', alg: 'RS256', use: 'sig' }],
  });
});

let ctx: TestContext;
beforeEach(async () => {
  ctx = await createTestContext({ env: FIREBASE_ENV, firebaseKeys: jwks });
});
afterEach(() => ctx.close());

/** A Firebase ID token as Firebase issues it after a phone sign-in, on the test clock. */
async function idToken(
  over: { claims?: JWTPayload; project?: string; ageS?: number; key?: Keys; kid?: string } = {},
) {
  const nowS = Math.floor(ctx.deps.now().getTime() / 1000);
  const issuedAt = nowS - (over.ageS ?? 5);
  const project = over.project ?? PROJECT;
  return new SignJWT({
    auth_time: issuedAt,
    user_id: 'fb-uid-1',
    phone_number: '+255712480001',
    firebase: { identities: { phone: ['+255712480001'] }, sign_in_provider: 'phone' },
    ...over.claims,
  })
    .setProtectedHeader({ alg: 'RS256', kid: over.kid ?? 'g1' })
    .setIssuer(`https://securetoken.google.com/${project}`)
    .setAudience(project)
    .setSubject('fb-uid-1')
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + 3600)
    .sign((over.key ?? google).privateKey);
}

const signIn = async (token: string) =>
  api(ctx, 'POST', '/v1/auth/firebase', { body: { idToken: token } });

describe('Firebase phone sign-in (ADR 048)', () => {
  it('turns a valid ID token into our own session for the verified phone', async () => {
    const r = await signIn(await idToken());
    expect(r.status).toBe(200);
    expect(r.body!.user.phoneE164).toBe('+255712480001');
    expect(r.body!.accessToken).toEqual(expect.any(String));
    const me = await api(ctx, 'GET', '/v1/me', { token: r.body!.accessToken });
    expect(me.status).toBe(200);
    // the refresh token works like one from the SMS code
    const refreshed = await api(ctx, 'POST', '/v1/auth/refresh', {
      body: { refreshToken: r.body!.refreshToken },
    });
    expect(refreshed.status).toBe(200);
    // signing in again finds the same account
    const again = await signIn(await idToken());
    expect(again.body!.user.id).toBe(r.body!.user.id);
  });

  it('refuses a token for another Firebase project', async () => {
    const r = await signIn(await idToken({ project: 'someone-elses-app' }));
    expect(r.status).toBe(401);
    expect(r.body!.error.details.reason).toBe('wrong_project');
  });

  it('refuses an expired token', async () => {
    const token = await idToken();
    ctx.clock.now += 2 * 3_600_000;
    const r = await signIn(token);
    expect(r.status).toBe(401);
    expect(r.body!.error.details.reason).toBe('expired');
  });

  it('refuses a sign-in older than ten minutes even while the token is still valid', async () => {
    const r = await signIn(await idToken({ ageS: 20 * 60 }));
    expect(r.status).toBe(401);
    expect(r.body!.error.details.reason).toBe('expired');
  });

  it('refuses a token without a verified phone number', async () => {
    const anonymous = await idToken({
      claims: { phone_number: undefined, firebase: { sign_in_provider: 'anonymous' } },
    });
    const r = await signIn(anonymous);
    expect(r.status).toBe(401);
    expect(r.body!.error.details.reason).toBe('phone_unverified');
    // an email sign-in that carries a phone claim is not a phone verification either
    const email = await idToken({ claims: { firebase: { sign_in_provider: 'password' } } });
    expect((await signIn(email)).body!.error.details.reason).toBe('phone_unverified');
    expect(await ctx.db.select().from(users)).toHaveLength(0);
  });

  it('refuses tokens not signed by Google and garbage', async () => {
    const forged = await signIn(await idToken({ key: stranger }));
    expect(forged.status).toBe(401);
    expect(forged.body!.error.details.reason).toBe('invalid_token');
    const unknownKid = await signIn(await idToken({ kid: 'nope' }));
    expect(unknownKid.status).toBe(401);
    expect((await signIn('x'.repeat(40))).status).toBe(401);
    expect((await signIn('short')).status).toBe(400);
  });

  it('still asks staff for the authenticator code and gives no access token before it', async () => {
    const first = await signIn(await idToken());
    await ctx.db
      .update(users)
      .set({ roleGlobal: 'admin', staffRole: 'admin' })
      .where(eq(users.id, first.body!.user.id));
    const tokensBefore = (await ctx.db.select().from(refreshTokens)).length;
    const r = await signIn(await idToken());
    expect(r.status).toBe(200);
    expect(r.body!.accessToken).toBeUndefined();
    expect(r.body!.refreshToken).toBeUndefined();
    expect(r.body!.secondFactor).toMatchObject({ enrolled: false, challenge: expect.any(String) });
    expect(await ctx.db.select().from(refreshTokens)).toHaveLength(tokensBefore);
    // the challenge leads on to the usual second factor
    const { challenge } = r.body!.secondFactor as { challenge: string };
    const enrol = await api(ctx, 'POST', '/v1/auth/staff/totp/enrol', { body: { challenge } });
    const done = await api(ctx, 'POST', '/v1/auth/staff/totp/verify', {
      body: { challenge, code: totpNow(ctx, enrol.body!.secret as string) },
    });
    expect(done.status).toBe(200);
    expect(done.body!.accessToken).toEqual(expect.any(String));
  });

  it('refuses suspended accounts', async () => {
    const first = await signIn(await idToken());
    await ctx.db
      .update(users)
      .set({ status: 'suspended' })
      .where(eq(users.id, first.body!.user.id));
    const r = await signIn(await idToken());
    expect(r.status).toBe(403);
    expect(r.body!.error.details.reason).toBe('suspended');
  });

  it('signs in Kenyan numbers even while the Kenya product is off', async () => {
    expect(ctx.deps.config.kenyaEnabled).toBe(false);
    const ke = await signIn(
      await idToken({
        claims: { phone_number: '+254712480001', firebase: { sign_in_provider: 'phone' } },
      }),
    );
    expect(ke.status).toBe(200);
    const start = await api(ctx, 'POST', '/v1/auth/firebase/start', {
      body: { phone: '+254712480002' },
    });
    expect(start.status).toBe(200);
  });

  it('signs in numbers from any country when anyCountry is enabled', async () => {
    const anyCountryCtx = await createTestContext({
      env: { ...FIREBASE_ENV, FIREBASE_ANY_COUNTRY: '1' },
      firebaseKeys: jwks,
    });
    try {
      const cfg = await api(anyCountryCtx, 'GET', '/v1/auth/config');
      expect(cfg.body).toMatchObject({ otpProvider: 'firebase', anyCountry: true });

      const start = await api(anyCountryCtx, 'POST', '/v1/auth/firebase/start', {
        body: { phone: '+256701234567' },
      });
      expect(start.status).toBe(200);
      expect(start.body).toEqual({ phone: '+256701234567' });

      const nowS = Math.floor(anyCountryCtx.deps.now().getTime() / 1000);
      const token = await new SignJWT({
        auth_time: nowS - 5,
        user_id: 'fb-uid-uganda',
        phone_number: '+256701234567',
        firebase: { identities: { phone: ['+256701234567'] }, sign_in_provider: 'phone' },
      })
        .setProtectedHeader({ alg: 'RS256', kid: 'g1' })
        .setIssuer(`https://securetoken.google.com/${PROJECT}`)
        .setAudience(PROJECT)
        .setSubject('fb-uid-uganda')
        .setIssuedAt(nowS - 5)
        .setExpirationTime(nowS + 3600)
        .sign(google.privateKey);

      const r = await api(anyCountryCtx, 'POST', '/v1/auth/firebase', { body: { idToken: token } });
      expect(r.status).toBe(200);
      expect(r.body!.user.phoneE164).toBe('+256701234567');
    } finally {
      await anyCountryCtx.close();
    }
  });

  it('always uses Firebase and refuses SMS/WhatsApp OTP endpoints for every country and fallback', async () => {
    const cfg = await api(ctx, 'GET', '/v1/auth/config');
    expect(cfg.body).toEqual({
      otpProvider: 'firebase',
      firebase: {
        projectId: PROJECT,
        apiKey: null,
        authDomain: `${PROJECT}.firebaseapp.com`,
        appId: null,
      },
      smsCountries: [],
    });
    for (const body of [
      { phone: '0712480001' },
      { phone: '0712480001', fallback: true, language: 'en' },
      { phone: '0712480001', fallback: true, language: 'sw' },
      { phone: '+254712480002' },
    ]) {
      const r = await api(ctx, 'POST', '/v1/auth/otp/request', { body });
      expect(r.status).toBe(409);
      expect(r.body!.error.details.reason).toBe('use_firebase');
    }
    const v = await api(ctx, 'POST', '/v1/auth/otp/verify', {
      body: { phone: '0712480001', code: '123456' },
    });
    expect(v.status).toBe(409);
    expect(v.body!.error.details.reason).toBe('use_firebase');
    expect(ctx.sms.sent).toHaveLength(0);
    expect(ctx.smsKe.sent).toHaveLength(0);
    expect(ctx.whatsapp.sent).toHaveLength(0);
  });

  it('ignores legacy AUTH_OTP_PROVIDER=sms, AUTH_FORCE_SMS=1, and AUTH_SMS_COUNTRIES=TZ', async () => {
    const legacy = await createTestContext({
      env: {
        AUTH_OTP_PROVIDER: 'sms',
        AUTH_FORCE_SMS: '1',
        AUTH_SMS_COUNTRIES: 'TZ',
        FIREBASE_PROJECT_ID: PROJECT,
      },
      firebaseKeys: jwks,
    });
    try {
      expect((await api(legacy, 'GET', '/v1/auth/config')).body).toEqual({
        otpProvider: 'firebase',
        firebase: {
          projectId: PROJECT,
          apiKey: null,
          authDomain: `${PROJECT}.firebaseapp.com`,
          appId: null,
        },
        smsCountries: [],
      });
      const tz = await api(legacy, 'POST', '/v1/auth/otp/request', {
        body: { phone: '0712480002' },
      });
      expect(tz.status).toBe(409);
      expect(tz.body!.error.details.reason).toBe('use_firebase');
      const ke = await api(legacy, 'POST', '/v1/auth/otp/request', {
        body: { phone: '+254712480002' },
      });
      expect(ke.status).toBe(409);
      expect(ke.body!.error.details.reason).toBe('use_firebase');
      expect(legacy.sms.sent).toHaveLength(0);
      expect(legacy.whatsapp.sent).toHaveLength(0);
    } finally {
      await legacy.close();
    }
  });
});

describe('Firebase-only configuration enforcement', () => {
  it('returns 503 instead of falling back to SMS when Firebase is not configured', async () => {
    const unconfigured = await createTestContext({ env: { FIREBASE_PROJECT_ID: '' } });
    try {
      expect((await api(unconfigured, 'GET', '/v1/auth/config')).status).toBe(503);
      expect(
        (
          await api(unconfigured, 'POST', '/v1/auth/firebase/start', {
            body: { phone: '0712480001' },
          })
        ).status,
      ).toBe(503);
      expect(
        (
          await api(unconfigured, 'POST', '/v1/auth/firebase', {
            body: { idToken: 'x'.repeat(40) },
          })
        ).status,
      ).toBe(503);
      const otp = await api(unconfigured, 'POST', '/v1/auth/otp/request', {
        body: { phone: '0712480001' },
      });
      expect(otp.status).toBe(409);
      expect(otp.body!.error.details.reason).toBe('use_firebase');
    } finally {
      await unconfigured.close();
    }
  });

  it('always enforces firebase in loadConfig and allows DB config when env has no project yet', () => {
    const base = { DATABASE_URL: 'x', JWT_SECRET: 'test-secret-at-least-16', KEY_ENC_SECRET: 'k' };
    const cfg = loadConfig({
      ...base,
      AUTH_OTP_PROVIDER: 'sms',
      AUTH_FORCE_SMS: '1',
      AUTH_SMS_COUNTRIES: 'TZ,KE',
    });
    expect(cfg.authOtpProvider).toBe('firebase');
    expect(cfg.authForceSms).toBe(false);
    expect(cfg.authSmsCountries).toEqual([]);
    expect(cfg.firebase).toBeNull();
  });
});
