import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import type { Context, MiddlewareHandler } from 'hono';
import { z, ZodError } from 'zod';
import { eq, sql } from 'drizzle-orm';
import { timingSafeEqual } from 'node:crypto';
import { hashGuestToken } from '@harusi/crypto';
import {
  metaVerifyChallenge,
  parseCloudStatuses,
  parseEvolutionUpdate,
  parseAfricasTalkingStatus,
  parseNextSmsStatus,
  verifyMetaSignature,
} from '@harusi/messaging';
import { users } from '@harusi/db';
import type { HealthResponse } from '@harusi/schemas';
import type { Deps } from './context';
import { ApiError } from './errors';
import { AuthService, parsePhone } from './auth/service';
import { SIGN_IN_COUNTRIES } from '@harusi/schemas/country';
import { verifyAccessToken, verifyGateToken, type GateClaims } from './auth/tokens';
import {
  clearCookieSession,
  cookieOrigin,
  cookieRefreshToken,
  toCookieSession,
} from './auth/session-cookie';
import { EventService } from './services/events';
import { GuestService } from './services/guests';
import { MemberService } from './services/members';
import { idempotent } from './idempotency';
import { CardService } from './services/cards';
import { DeliveryService, MESSAGE_BUCKETS } from './services/delivery';
import { ScheduledSendService } from './services/scheduled';
import { PrintService } from './services/print';
import { AuditService, PrivacyService } from './services/audit';
import { GateService, type GateActor } from './services/gate';
import { cardContentSchema, cardKindSchema } from '@harusi/schemas/card-content';
import { fromLegacyKeys, mayNeedLegacyAliases, withLegacyAliases } from './compat';
import { PilotMetricsService } from './services/pilot-metrics';
import { OpsService } from './services/ops';
import { requireStaff, type StaffCaller } from './services/staff-guard';
import { MessagingSettingsService } from './services/messaging-settings';
import { PaymentSettingsService } from './services/payment-settings';
import { SignInSettingsService, signInOf } from './services/signin-settings';
import { BrandingService } from './services/branding';
import { AppReleaseService } from './services/app-release';
import { MemoriesService, type MemoryPhotoSize } from './services/memories';
import { Readable } from 'node:stream';
import { MESSAGING_ROUTES } from '@harusi/schemas/messaging-settings';
import { PAYMENT_ROUTES } from '@harusi/schemas/payment-settings';
import { SIGNIN_PROVIDERS } from '@harusi/schemas/signin-settings';
import { BODY_FONT_KEYS, DISPLAY_FONT_KEYS } from '@harusi/schemas/branding';
import { MANUAL_METHODS, MOBILE_METHODS, PledgeService } from './services/pledges';
import { clientIp, RateLimiter } from './rate-limit';
import { ReportService } from './services/reports';
import { safeErrorMessage } from './observability';
import { BillingService } from './services/billing';
import { SmsCampaignService } from './services/sms-campaigns';
import { smsTargetSchema } from '@harusi/schemas/sms';
import {
  ANALYTICS_EVENT_NAMES,
  createAnalyticsService,
  guestCountBucket,
} from './services/analytics';
import { GrowthReportService } from './services/growth-report';
import { ensureUserReferralCode } from './services/referrals';

type Env = { Variables: { userId: string; mfa: boolean; gate?: GateClaims } };

/** Kumbukumbu photos (ADR 050): never cached by shared caches, never sniffed as anything but WebP. */
const PHOTO_HEADERS = {
  'content-type': 'image/webp',
  'cache-control': 'private, max-age=86400',
  'x-content-type-options': 'nosniff',
};

function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  throw new ApiError('validation', 'Invalid input', {
    issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
  });
}

async function body(c: Context): Promise<unknown> {
  const json = await c.req.json().catch(() => {
    throw new ApiError('validation', 'Body must be JSON');
  });
  assertSaneCollections(json);
  return fromLegacyKeys(json); // deprecated `*Tzs` names, see compat.ts
}

/** No request legitimately carries more: the largest list any route accepts is 5,000 guest ids. */
const MAX_COLLECTION = 5_000;
const MAX_DEPTH = 12;

/**
 * Refuses a body with a huge array, a huge object or deep nesting before any schema runs. zod 3
 * validates every element of a collection before it applies `.max()`, so an oversized one costs
 * memory even though it is rejected (GHSA-mrhx-c7xc-m3w5, fixed only in zod 4).
 */
export function assertSaneCollections(value: unknown, depth = 0): void {
  if (typeof value !== 'object' || value === null) return;
  const items = Array.isArray(value) ? value : Object.values(value);
  if (depth > MAX_DEPTH || items.length > MAX_COLLECTION)
    throw new ApiError('validation', 'Invalid input', { reason: 'collection_too_large' });
  for (const v of items) assertSaneCollections(v, depth + 1);
}

const phone = z.string().min(1).max(30);
const optionalDate = z.coerce.date().nullish();
const eventBase = z.object({
  title: z.string().trim().min(2).max(80),
  eventKind: z.string().trim().max(40).nullish(),
  country: z.enum(['TZ', 'KE']).optional(),
  coupleNames: z.string().trim().min(2).max(120),
  dateStart: z.coerce.date(),
  venueName: z.string().trim().max(120).nullish(),
  // http(s) only: `z.string().url()` alone accepts `javascript:` and `data:` URLs, and this one
  // becomes a link on every guest card.
  venueMapUrl: z
    .string()
    .url()
    .max(500)
    .refine((u) => /^https?:\/\//i.test(u), 'Map link must start with http:// or https://')
    .nullish(),
  dressCode: z.string().trim().max(80).nullish(),
  committeePhone: z.string().trim().max(30).nullish(),
  senderName: z.string().trim().max(120).nullish(),
  greeting: z.string().trim().max(200).nullish(),
  languageDefault: z.enum(['sw', 'en']).optional(),
  rsvpDeadline: optionalDate,
  contributionTarget: z.number().int().min(0).nullish(),
  pledgesEnabled: z.boolean().optional(),
  showReferralFooter: z.boolean().nullable().optional(),
  memoriesEnabled: z.boolean().optional(),
  brandTheme: z.record(z.unknown()).nullish(),
  cardContent: cardContentSchema.optional(),
  /** ADR 055: `sms` = SMS reminders only. Set on create; the PATCH schema drops it. */
  product: z.enum(['cards', 'sms']).optional(),
});
/** Who a send goes to (ADR 030); whether the audience fits the kind is checked by the service. */
const sendTargetSchema = z.union([
  z.enum(['remaining', 'failed', 'unanswered', 'confirmed', 'all']),
  z.object({ guestIds: z.array(z.string().uuid()).min(1).max(1000) }),
  z.object({ group: z.string().min(1).max(40) }),
]);
const sendInputSchema = z.object({
  target: sendTargetSchema,
  channel: z.enum(['auto', 'whatsapp', 'sms']).optional(),
  whatsappFallbackToSms: z.boolean().optional(),
  kind: z.enum(['invite', 'reminder']).optional(),
  /** Which cards: invitation or contribution; left out, both, as before (ADR 041). */
  cardKind: cardKindSchema.optional(),
});
const signupAttributionSchema = z.object({
  utmSource: z.string().max(100).nullish(),
  utmMedium: z.string().max(100).nullish(),
  utmCampaign: z.string().max(100).nullish(),
  referrerHost: z.string().max(255).nullish(),
  referralCode: z.string().max(40).nullish(),
});
const guestBase = z.object({
  displayName: z.string().trim().min(2).max(80),
  phone: phone.nullish().or(z.literal('')),
  groupLabel: z.string().trim().max(40).nullish(),
  partySizeAllowed: z.number().int().min(1).max(10).optional(),
  cardKind: cardKindSchema.optional(),
  hasSmartphone: z.boolean().nullish(),
  language: z.enum(['sw', 'en']).optional(),
  inviteChannelPref: z.enum(['whatsapp', 'sms', 'print', 'mixed']).optional(),
  printCard: z.boolean().optional(),
  notes: z.string().max(500).nullish(),
});

export function createApp(deps: Deps) {
  const app = new Hono<Env>();
  // Deprecated `*Tzs` money names are added next to the new ones for one release (see compat.ts).
  app.use('/v1/*', async (c, next) => {
    await next();
    const res = c.res;
    if (!res.headers.get('content-type')?.includes('application/json')) return;
    const text = await res.clone().text();
    if (!text || !mayNeedLegacyAliases(text)) return;
    const headers = new Headers(res.headers);
    headers.delete('content-length');
    c.res = new Response(JSON.stringify(withLegacyAliases(JSON.parse(text))), {
      status: res.status,
      headers,
    });
  });
  // Security headers on every response (§9). The API only returns JSON, CSV and PDF, so nothing
  // it sends should ever be rendered or framed: a locked-down CSP costs nothing.
  const secure = secureHeaders({
    strictTransportSecurity: 'max-age=63072000; includeSubDomains',
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    referrerPolicy: 'no-referrer',
    xFrameOptions: 'DENY',
  });
  // Kumbukumbu photos (ADR 050) are shown on the guest page, another origin, with <img>: the default
  // `same-origin` resource policy would make every browser block them.
  const securePhoto = secureHeaders({
    strictTransportSecurity: 'max-age=63072000; includeSubDomains',
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    referrerPolicy: 'no-referrer',
    xFrameOptions: 'DENY',
    crossOriginResourcePolicy: 'cross-origin',
  });
  const guestPhoto = /^\/v1\/c\/[^/]+\/memories\/[^/]+\/(thumb|medium|full)$/;
  // The public logo route sets its own, stricter set (it serves an image, so it also needs `sandbox`
  // and an inline-style allowance); the global middleware would overwrite it after the handler runs.
  app.use('*', (c, next) =>
    c.req.path === '/v1/branding/logo' || c.req.path === '/v1/branding/favicon'
      ? next()
      : guestPhoto.test(c.req.path)
        ? securePhoto(c, next)
        : secure(c, next),
  );
  // One JSON line per request, never with a card token, PIN, OTP or phone number in it: the route
  // pattern (`/v1/c/:token/pay`) is logged, not the real path (§12).
  app.use('*', async (c, next) => {
    const t0 = Date.now();
    await next();
    if (deps.config.logRequests)
      console.log(
        JSON.stringify({
          level: c.res.status >= 500 ? 'error' : 'info',
          msg: 'req',
          method: c.req.method,
          route: c.req.routePath,
          status: c.res.status,
          ms: Date.now() - t0,
        }),
      );
  });
  // The web app and the API are on different origins (APP_BASE_URL vs the API host).
  app.use(
    '*',
    cors({
      origin: deps.config.corsOrigins,
      allowHeaders: ['authorization', 'content-type', 'idempotency-key', 'x-session-transport'],
      // Only for the refresh cookie on /v1/auth (auth/session-cookie.ts). The origin list is explicit,
      // never `*`, so allowing credentials opens nothing to other sites.
      credentials: true,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      exposeHeaders: ['idempotent-replayed'],
      maxAge: 600,
    }),
  );
  // No body is read whole without a ceiling (§9): public routes and webhooks would otherwise buffer
  // whatever the edge lets through. Only guest import, Kumbukumbu photos and the staff APK need more than 1 MB.
  const MB = 1024 * 1024;
  const limited = (maxSize: number) =>
    bodyLimit({
      maxSize,
      onError: (c) =>
        c.json(
          new ApiError('validation', 'Request body too large', {
            reason: 'body_too_large',
            maxBytes: maxSize,
          }).toJSON(),
          413,
        ),
    });
  const bodyLimits = { default: limited(MB), upload: limited(10 * MB), apk: limited(160 * MB) };
  app.use('/v1/*', (c, next) => {
    const p = c.req.path;
    if (c.req.method === 'PUT' && p === '/v1/ops/app/android') return bodyLimits.apk(c, next);
    // a photo may be 8 MB (MAX_PHOTO_BYTES) plus its multipart wrapping
    if (/^\/v1\/events\/[^/]+\/(guests\/import|memories)$/.test(p))
      return bodyLimits.upload(c, next);
    return bodyLimits.default(c, next);
  });
  const auth = new AuthService(deps);
  const eventsSvc = new EventService(deps);
  const guestsSvc = new GuestService(deps, eventsSvc);
  const membersSvc = new MemberService(deps, eventsSvc);
  const cardsSvc = new CardService(deps);
  const deliverySvc = new DeliveryService(deps, eventsSvc);
  const scheduledSvc = new ScheduledSendService(deps, eventsSvc, deliverySvc);
  const smsSvc = new SmsCampaignService(deps, eventsSvc);
  const printSvc = new PrintService(deps, eventsSvc, guestsSvc);
  const gateSvc = new GateService(deps, eventsSvc);
  const pledgeSvc = new PledgeService(deps, eventsSvc);
  const siteHost = (() => {
    try {
      return new URL(deps.config.appBaseUrl).host;
    } catch {
      return 'kadisasa.com';
    }
  })();
  const analyticsSvc = createAnalyticsService(deps, siteHost);
  const pilotSvc = new PilotMetricsService(deps);
  const growthReportSvc = new GrowthReportService(deps);
  const opsSvc = new OpsService(deps);
  const billingSvc = new BillingService(deps, eventsSvc, async (ev) => {
    const mkt = ev.country === 'KE' ? 'ke' : 'tz';
    await analyticsSvc.record({
      name: 'first_payment',
      path: '/app/billing',
      ip: '127.0.0.1',
      userAgent: 'api',
      market: mkt,
      locale: 'sw',
      edition: mkt === 'tz' ? 'sw' : mkt,
      properties: {
        country: ev.country,
        ...(ev.eventKind ? { event_kind: ev.eventKind.slice(0, 64) } : {}),
      },
    });
  });
  const messagingSvc = deps.messagingSettings ?? new MessagingSettingsService(deps);
  const paymentSettingsSvc = deps.paymentSettings ?? new PaymentSettingsService(deps);
  const signInSettingsSvc = deps.signInSettings ?? new SignInSettingsService(deps);
  const brandingSvc = new BrandingService(deps);
  const appReleaseSvc = new AppReleaseService(deps);
  const memoriesSvc = new MemoriesService(deps, eventsSvc);
  const auditSvc = new AuditService(deps, eventsSvc);
  const privacySvc = new PrivacyService(deps, eventsSvc);
  const reportSvc = new ReportService(deps, eventsSvc, deliverySvc, pledgeSvc, gateSvc);
  const payStarts = new RateLimiter(deps.now, 10, 60_000, 'pay-start', deps.rateStore);
  const payReads = new RateLimiter(deps.now, 120, 60_000, 'pay-read', deps.rateStore);
  const gateJoins = new RateLimiter(deps.now, 20, 60_000, 'gate-join', deps.rateStore);
  // On top of the per-account lockout in StaffTotpService (ADR 040).
  const staffFactor = new RateLimiter(deps.now, 10, 60_000, 'staff-2fa', deps.rateStore);
  // Public endpoints are rate-limited per client and per token (§9) so tokens cannot be probed.
  const cardReads = new RateLimiter(
    deps.now,
    deps.config.cardReadLimit,
    60_000,
    'card-read',
    deps.rateStore,
  );
  const cardWrites = new RateLimiter(deps.now, 20, 60_000, 'card-write', deps.rateStore);
  // A Kumbukumbu page loads up to 30 thumbnails at once; photos get their own, larger budget.
  const memoryPhotos = new RateLimiter(deps.now, 600, 60_000, 'memory-photo', deps.rateStore);
  // a test message goes to the caller's own phone and costs us a send: a few per ten minutes
  const testSends = new RateLimiter(deps.now, 5, 600_000, 'test-send', deps.rateStore);
  // Looking many numbers up on WhatsApp too often can get the line flagged: a few runs per ten minutes.
  const whatsappChecks = new RateLimiter(deps.now, 5, 600_000, 'whatsapp-check', deps.rateStore);
  const analyticsIngest = new RateLimiter(deps.now, 120, 60_000, 'analytics', deps.rateStore);
  const client = (c: Context) => clientIp((h) => c.req.header(h), deps.config.clientIpHeader);
  const emitAnalytics = (
    c: Context,
    name: (typeof ANALYTICS_EVENT_NAMES)[number],
    opts: {
      path?: string;
      country?: string;
      market?: 'tz' | 'ke' | 'ug';
      properties?: Record<string, string>;
    } = {},
  ) => {
    const mkt = opts.market ?? (opts.country === 'KE' ? 'ke' : opts.country === 'UG' ? 'ug' : 'tz');
    void analyticsSvc
      .record({
        name,
        path: opts.path ?? c.req.path,
        ip: client(c) || '127.0.0.1',
        userAgent: (c.req.header('user-agent') || 'api').slice(0, 512),
        market: mkt,
        locale: 'sw',
        edition: mkt === 'tz' ? 'sw' : mkt,
        referrer: c.req.header('referer'),
        properties: { ...(opts.country ? { country: opts.country } : {}), ...opts.properties },
      })
      .catch(() => {});
  };
  // Each login code is a paid SMS: cap them per IP across numbers, and in total (SMS pumping, §9).
  const otpByIp = new RateLimiter(
    deps.now,
    deps.config.otpIpHourlyLimit,
    3_600_000,
    'otp-ip',
    deps.rateStore,
  );
  const otpTotal = new RateLimiter(
    deps.now,
    deps.config.otpGlobalHourlyLimit,
    3_600_000,
    'otp-all',
    deps.rateStore,
  );
  // Firebase already limits code requests; this only stops token-guessing floods on our side.
  const firebaseSignIns = new RateLimiter(deps.now, 30, 600_000, 'firebase-signin', deps.rateStore);
  // Firebase codes per phone number per hour: generous enough for retries, still caps pumping.
  const firebaseCodes = new RateLimiter(deps.now, 10, 3_600_000, 'firebase-code', deps.rateStore);
  // Code guesses and token swaps per IP: the per-number lock stops guessing one number, this stops one
  // client walking many numbers (or hammering refresh/logout with made-up tokens).
  const authAttempts = new RateLimiter(deps.now, 60, 600_000, 'auth-attempt', deps.rateStore);
  let otpAlertAt = 0; // one alert per 10 minutes, not one per refused request

  const requireAuth: MiddlewareHandler<Env> = async (c, next) => {
    const h = c.req.header('authorization');
    if (!h?.startsWith('Bearer ')) throw new ApiError('unauthorized', 'Missing bearer token');
    const claims = await verifyAccessToken(deps, h.slice(7));
    const [u] = await deps.db
      .select({ status: users.status })
      .from(users)
      .where(eq(users.id, claims.userId));
    if (!u) throw new ApiError('unauthorized', 'Unknown user');
    if (u.status === 'suspended')
      throw new ApiError('forbidden', 'Account suspended', { reason: 'suspended' });
    c.set('userId', claims.userId);
    c.set('mfa', claims.mfa === true);
    await next();
  };

  /**
   * Gate agents carry a token scoped to one event (issued after link + PIN). It is only accepted on
   * that event's `/gate/` routes; everything else needs a normal user token.
   */
  const gateOrUser: MiddlewareHandler<Env> = async (c, next) => {
    const h = c.req.header('authorization');
    const m = /^\/v1\/events\/([^/]+)\/gate\//.exec(c.req.path);
    if (m && h?.startsWith('Bearer ')) {
      const claims = await verifyGateToken(deps, h.slice(7));
      if (claims) {
        if (claims.eventId !== m[1]) throw new ApiError('forbidden', 'Wrong event');
        c.set('gate', claims);
        return next();
      }
    }
    return requireAuth(c, next);
  };
  /** Staff routes check the role and the second factor themselves (staff-guard.ts, ADR 040). */
  const staff = (c: Context<Env>): StaffCaller => ({ userId: c.get('userId'), mfa: c.get('mfa') });
  const actorOf = (c: Context<Env>): GateActor => {
    const claims = c.get('gate');
    return claims ? { kind: 'gate', claims } : { kind: 'user', userId: c.get('userId') };
  };

  // Readiness (§11): healthy only when the database answers; /health stays a cheap liveness probe.
  app.get('/ready', async (c) => {
    try {
      await deps.db.execute(sql`select 1`);
      // Pool numbers (ADR 065): `waiting` above 0 for long means DB_POOL_MAX is too low.
      const pool = deps.dbPoolStats?.();
      return c.json({ status: 'ready', time: deps.now().toISOString(), ...(pool ? { pool } : {}) });
    } catch {
      return c.json({ status: 'unavailable', time: deps.now().toISOString() }, 503);
    }
  });
  app.get('/health', (c) => {
    const res: HealthResponse = {
      status: 'ok',
      service: 'api',
      time: deps.now().toISOString(),
      version: process.env.GIT_SHA || 'dev',
    };
    return c.json(res);
  });

  // ---- auth
  /** The web origin asking for its refresh token in an HttpOnly cookie (M-05), else null. */
  const webSession = (c: Context) => cookieOrigin(c, deps.config.corsOrigins);
  /** The login-code budget, shared by our SMS codes and Firebase's (each one is a paid SMS). */
  const codeBudget = async (c: Context) => {
    await otpByIp.check(`ip:${client(c)}`);
    try {
      await otpTotal.check('all');
    } catch (e) {
      // Past the hourly total something is pumping SMS: refuse, and tell staff (spend alert).
      if (deps.now().getTime() - otpAlertAt > 600_000) {
        otpAlertAt = deps.now().getTime();
        deps.reportError?.(new Error('OTP hourly limit reached: login codes are being refused'));
      }
      throw e;
    }
  };
  app.post('/v1/auth/otp/request', async (c) => {
    const {
      phone: p,
      fallback,
      language,
    } = parse(
      z.object({
        phone,
        fallback: z.boolean().optional(),
        language: z.enum(['sw', 'en']).optional(),
      }),
      await body(c),
    );
    await codeBudget(c);
    const res = await auth.requestOtp(p, fallback, language, client(c));
    const country = res.phone.startsWith('+254')
      ? 'KE'
      : res.phone.startsWith('+256')
        ? 'UG'
        : 'TZ';
    emitAnalytics(c, 'signup_started', {
      country,
      properties: { channel: fallback ? 'sms' : 'whatsapp' },
    });
    return c.json(res);
  });
  app.post('/v1/auth/otp/verify', async (c) => {
    await authAttempts.check(`ip:${client(c)}`);
    const {
      phone: p,
      code,
      attribution,
    } = parse(
      z.object({
        phone,
        code: z.string().regex(/^\d{6}$/),
        attribution: signupAttributionSchema.optional(),
      }),
      await body(c),
    );
    const web = webSession(c);
    const { isNewUser, referred, ...res } = await auth.verifyOtp(p, code, client(c), attribution);
    if (isNewUser) {
      const country = res.user.phoneE164.startsWith('+254')
        ? 'KE'
        : res.user.phoneE164.startsWith('+256')
          ? 'UG'
          : 'TZ';
      emitAnalytics(c, 'signup_completed', {
        country,
        properties: {
          ...(attribution?.utmSource ? { utm_source: attribution.utmSource.slice(0, 64) } : {}),
          ...(attribution?.utmMedium ? { utm_medium: attribution.utmMedium.slice(0, 64) } : {}),
          ...(attribution?.utmCampaign
            ? { utm_campaign: attribution.utmCampaign.slice(0, 64) }
            : {}),
        },
      });
      if (referred) {
        emitAnalytics(c, 'referral_signup', {
          country,
          properties: {
            ...(attribution?.referralCode
              ? { referral_code: attribution.referralCode.slice(0, 64) }
              : {}),
            ...(attribution?.utmSource ? { utm_source: attribution.utmSource.slice(0, 64) } : {}),
          },
        });
      }
    }
    return c.json(toCookieSession(c, web, res));
  });
  // Which sign-in flow clients use (ADR 048); the Firebase web values are public by design.
  app.get('/v1/auth/config', (c) => {
    const { provider, firebase: fb, anyCountry } = signInOf(deps);
    return c.json(
      provider === 'firebase' && fb
        ? {
            otpProvider: 'firebase' as const,
            firebase: {
              projectId: fb.projectId,
              apiKey: fb.apiKey,
              authDomain: fb.authDomain,
              appId: fb.appId,
            },
            ...(anyCountry ? { anyCountry: true } : {}),
            // These countries sign in with our own SMS code instead (NextSMS for Tanzania).
            smsCountries: deps.config.authSmsCountries ?? [],
          }
        : { otpProvider: 'sms' as const },
    );
  });
  // Our apps ask here before asking Firebase to text a code, so Firebase codes spend the same per-IP and
  // hourly budget as our own SMS codes, plus a per-number cap. A caller that skips our apps and talks
  // to Firebase directly is stopped by Firebase's own settings (SMS region policy, App Check).
  app.post('/v1/auth/firebase/start', async (c) => {
    const { phone: p } = parse(z.object({ phone }), await body(c));
    const { anyCountry } = signInOf(deps);
    const e164 = parsePhone(p, 'TZ', SIGN_IN_COUNTRIES, anyCountry);
    await codeBudget(c);
    await firebaseCodes.check(`p:${e164}`);
    const country = e164.startsWith('+254') ? 'KE' : e164.startsWith('+256') ? 'UG' : 'TZ';
    emitAnalytics(c, 'signup_started', { country, properties: { channel: 'firebase' } });
    return c.json({ phone: e164 });
  });
  app.post('/v1/auth/firebase', async (c) => {
    await firebaseSignIns.check(`ip:${client(c)}`);
    const { idToken, attribution } = parse(
      z.object({
        idToken: z.string().min(20).max(4096),
        attribution: signupAttributionSchema.optional(),
      }),
      await body(c),
    );
    const web = webSession(c);
    const { anyCountry } = signInOf(deps);
    const { isNewUser, referred, ...res } = await auth.verifyFirebase(
      idToken,
      anyCountry,
      attribution,
    );
    if (isNewUser) {
      const country = res.user.phoneE164.startsWith('+254')
        ? 'KE'
        : res.user.phoneE164.startsWith('+256')
          ? 'UG'
          : 'TZ';
      emitAnalytics(c, 'signup_completed', {
        country,
        properties: {
          ...(attribution?.utmSource ? { utm_source: attribution.utmSource.slice(0, 64) } : {}),
          ...(attribution?.utmMedium ? { utm_medium: attribution.utmMedium.slice(0, 64) } : {}),
          ...(attribution?.utmCampaign
            ? { utm_campaign: attribution.utmCampaign.slice(0, 64) }
            : {}),
        },
      });
      if (referred) {
        emitAnalytics(c, 'referral_signup', {
          country,
          properties: {
            ...(attribution?.referralCode
              ? { referral_code: attribution.referralCode.slice(0, 64) }
              : {}),
          },
        });
      }
    }
    return c.json(toCookieSession(c, web, res));
  });
  app.post('/v1/auth/refresh', async (c) => {
    await authAttempts.check(`ip:${client(c)}`);
    const web = webSession(c);
    const input = parse(z.object({ refreshToken: z.string().min(10).optional() }), await body(c));
    const refreshToken = input.refreshToken ?? (web ? cookieRefreshToken(c, web) : undefined);
    if (!refreshToken) throw new ApiError('unauthorized', 'Invalid refresh token');
    try {
      return c.json(toCookieSession(c, web, await auth.refresh(refreshToken)));
    } catch (e) {
      // a spent or expired cookie is of no further use to the browser
      if (web && !input.refreshToken) clearCookieSession(c, web);
      throw e;
    }
  });
  // Staff second factor (ADR 040): the challenge from /otp/verify, never an access token.
  const challenge = z.string().min(20).max(2000);
  app.post('/v1/auth/staff/totp/enrol', async (c) => {
    await staffFactor.check(`ip:${client(c)}`);
    const input = parse(z.object({ challenge }), await body(c));
    const issuer = (await brandingSvc.publicView()).businessName;
    return c.json(await auth.startStaffEnrolment(input.challenge, issuer));
  });
  app.post('/v1/auth/staff/totp/verify', async (c) => {
    await staffFactor.check(`ip:${client(c)}`);
    const input = parse(z.object({ challenge, code: z.string().regex(/^\d{6}$/) }), await body(c));
    const web = webSession(c);
    return c.json(
      toCookieSession(c, web, await auth.verifyStaffSecondFactor(input.challenge, input.code)),
    );
  });
  app.post('/v1/auth/logout', async (c) => {
    await authAttempts.check(`ip:${client(c)}`);
    const web = webSession(c);
    const input = parse(z.object({ refreshToken: z.string().min(10).optional() }), await body(c));
    const refreshToken = input.refreshToken ?? (web ? cookieRefreshToken(c, web) : undefined);
    if (refreshToken) await auth.logout(refreshToken);
    if (web) clearCookieSession(c, web);
    return c.json({ ok: true });
  });

  app.use('/v1/*', async (c, next) =>
    c.req.path.startsWith('/v1/auth/') ||
    c.req.path.startsWith('/v1/c/') ||
    c.req.path.startsWith('/v1/webhooks/') ||
    c.req.path.startsWith('/v1/payments/webhook/') ||
    c.req.path === '/v1/gate/join' ||
    c.req.path === '/v1/branding' ||
    c.req.path === '/v1/pricing' ||
    c.req.path === '/v1/app/android' ||
    c.req.path === '/v1/app/android.apk' ||
    c.req.path === '/v1/analytics' ||
    c.req.path === '/v1/branding/logo' ||
    c.req.path === '/v1/branding/favicon' ||
    /^\/v1\/payments\/[^/]+\/status$/.test(c.req.path)
      ? next()
      : gateOrUser(c, next),
  );
  // Idempotency-Key (§8) on the endpoints where a retry would otherwise duplicate or rotate things.
  const once = idempotent(deps);
  app.post('/v1/events/:id/guests', once);
  app.post('/v1/events/:id/guests/import', once);
  app.post('/v1/guests/:id/reissue', once);
  app.post('/v1/events/:id/invitations/send', once);
  app.post('/v1/events/:id/scheduled-sends', once);
  app.post('/v1/events/:id/sms/campaigns', once);
  app.post('/v1/payments/manual', once);

  app.post('/v1/analytics', async (c) => {
    await analyticsIngest.check(`ip:${client(c)}`);
    const raw = await c.req.text();
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      throw new ApiError('validation', 'Body must be JSON');
    }
    const input = parse(
      z.object({
        name: z.enum(ANALYTICS_EVENT_NAMES),
        path: z.string().min(1).max(640),
        market: z.enum(['tz', 'ke', 'ug']).default('tz'),
        locale: z.enum(['sw', 'en']).default('sw'),
        edition: z.enum(['sw', 'en', 'ke', 'ug']).default('sw'),
        referrer: z.string().max(2048).optional(),
        properties: z.record(z.string(), z.string().max(64)).optional(),
      }),
      parsedJson,
    );
    await analyticsSvc.record({
      ...input,
      ip: client(c) || '127.0.0.1',
      userAgent: (c.req.header('user-agent') || 'web').slice(0, 512),
      referrer: input.referrer ?? c.req.header('referer'),
    });
    return c.body(null, 204);
  });

  app.get('/v1/me', async (c) => {
    const [u] = await deps.db
      .select()
      .from(users)
      .where(eq(users.id, c.get('userId')));
    const referralCode = u
      ? (u.referralCode ?? (await ensureUserReferralCode(deps.db, u.id)))
      : null;
    return c.json({
      id: u!.id,
      name: u!.name,
      phoneE164: u!.phoneE164,
      referralCode,
      roleGlobal: u!.roleGlobal,
      // Staff level (ADR 012) so /ops shows only the actions this person may use.
      staffRole: u!.roleGlobal === 'admin' ? (u!.staffRole ?? 'support') : null,
    });
  });
  app.patch('/v1/me', async (c) => {
    const { name } = parse(z.object({ name: z.string().trim().min(2).max(80) }), await body(c));
    const [u] = await deps.db
      .update(users)
      .set({ name })
      .where(eq(users.id, c.get('userId')))
      .returning();
    return c.json({ id: u!.id, name: u!.name });
  });

  // ---- public guest card (no login; the card token is the credential)
  app.get('/v1/c/:token', async (c) => {
    await cardReads.check(`ip:${client(c)}`);
    await cardReads.check(`t:${c.req.param('token').slice(0, 8)}`);
    const v = await cardsSvc.get(c.req.param('token'));
    // The card shows a Kumbukumbu button only when the page has something to show (ADR 050).
    const memoriesAvailable = v.event ? await memoriesSvc.availableFor(v.event.id) : false;
    return c.json({ ...v, memoriesAvailable });
  });
  app.get('/v1/c/:token/preview', async (c) => {
    await cardReads.check(`ip:${client(c)}`);
    await cardReads.check(`t:${c.req.param('token').slice(0, 8)}`);
    const v = await cardsSvc.preview(c.req.param('token'));
    return c.json({ ...v, qrPayload: null });
  });
  app.get('/v1/c/:token/memories', async (c) => {
    await cardReads.check(`ip:${client(c)}`);
    await cardReads.check(`t:${c.req.param('token').slice(0, 8)}`);
    return c.json(await memoriesSvc.forGuest(c.req.param('token'), cardsSvc));
  });
  app.get('/v1/c/:token/memories/:mid/:size{thumb|medium|full}', async (c) => {
    await memoryPhotos.check(`ip:${client(c)}`);
    const eventId = await memoriesSvc.guestEvent(c.req.param('token'), cardsSvc);
    const bytes = await memoriesSvc.photo(
      eventId,
      c.req.param('mid'),
      c.req.param('size') as MemoryPhotoSize,
    );
    if (!bytes) throw new ApiError('not_found', 'Photo not found');
    return c.body(bytes, 200, PHOTO_HEADERS);
  });
  app.post('/v1/c/:token/memories/:mid/reactions', async (c) => {
    await cardWrites.check(`ip:${client(c)}`);
    const { reaction } = parse(z.object({ reaction: z.string().min(1).max(20) }), await body(c));
    return c.json(
      await memoriesSvc.toggleReaction(
        c.req.param('token'),
        c.req.param('mid'),
        reaction,
        cardsSvc,
      ),
    );
  });
  app.post('/v1/c/:token/memories/:mid/messages', async (c) => {
    await cardWrites.check(`ip:${client(c)}`);
    const { body: msgBody } = parse(z.object({ body: z.string().max(500) }), await body(c));
    return c.json(
      await memoriesSvc.addMessage(c.req.param('token'), c.req.param('mid'), msgBody, cardsSvc),
      201,
    );
  });
  app.post('/v1/c/:token/reminders/opt-out', async (c) => {
    await cardWrites.check(`ip:${client(c)}`);
    const ok = await deliverySvc.optOutReminders(hashGuestToken(c.req.param('token')));
    if (!ok) throw new ApiError('not_found', 'Invalid link');
    return c.json({ ok: true });
  });

  // ---- delivery webhooks (§9: verified with a shared secret, compared in constant time)
  const webhookAuth = (c: Context) => {
    const want = deps.config.webhookSecret;
    if (!want) throw new ApiError('forbidden', 'Webhooks are not configured');
    const got = c.req.header('x-webhook-secret') ?? '';
    const a = Buffer.from(got);
    const b = Buffer.from(want);
    if (a.length !== b.length || !timingSafeEqual(a, b))
      throw new ApiError('unauthorized', 'Bad webhook secret');
  };
  app.post('/v1/webhooks/whatsapp', async (c) => {
    webhookAuth(c);
    const updates = parseEvolutionUpdate(await body(c));
    for (const u of updates) {
      await deliverySvc.recordDelivery(u.providerMsgId, u.state);
      await auth.otp.recordDelivery(u.providerMsgId, u.state);
    }
    return c.json({ ok: true, updates: updates.length });
  });
  // Official WhatsApp Cloud API: Meta's subscribe handshake, then HMAC-signed status callbacks.
  app.get('/v1/webhooks/whatsapp-cloud', (c) => {
    const want = deps.config.whatsappCloud?.verifyToken;
    if (!want) throw new ApiError('forbidden', 'Webhooks are not configured');
    // Without the App Secret every signed callback below is refused. Passing the handshake anyway
    // would tell Meta the subscription works while delivery and failure reports are all dropped.
    if (!deps.config.whatsappCloud?.appSecret)
      throw new ApiError(
        'forbidden',
        'Save the WhatsApp App Secret before subscribing the webhook',
      );
    const q = c.req.query();
    const challenge = metaVerifyChallenge(
      { mode: q['hub.mode'], token: q['hub.verify_token'], challenge: q['hub.challenge'] },
      want,
    );
    if (challenge === null) throw new ApiError('forbidden', 'Bad verify token');
    return c.text(challenge);
  });
  app.post('/v1/webhooks/whatsapp-cloud', async (c) => {
    const secret = deps.config.whatsappCloud?.appSecret;
    if (!secret) throw new ApiError('forbidden', 'Webhooks are not configured');
    const raw = await c.req.text();
    if (!verifyMetaSignature(raw, c.req.header('x-hub-signature-256'), secret))
      throw new ApiError('unauthorized', 'Bad signature');
    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      throw new ApiError('validation', 'Body must be JSON');
    }
    const updates = parseCloudStatuses(payload);
    for (const u of updates) {
      await deliverySvc.recordDelivery(
        u.providerMsgId,
        u.state,
        u.failureReason ? { failureReason: u.failureReason } : undefined,
      );
      await auth.otp.recordDelivery(u.providerMsgId, u.state);
    }
    return c.json({ ok: true, updates: updates.length });
  });
  app.post('/v1/webhooks/sms', async (c) => {
    webhookAuth(c);
    const p = parse(
      z.object({
        messageId: z.union([z.string(), z.number()]),
        status: z.object({ groupName: z.string().optional(), name: z.string().optional() }),
      }),
      await body(c),
    );
    const known = await deliverySvc.recordDelivery(
      String(p.messageId),
      parseNextSmsStatus(p.status),
    );
    return c.json({ ok: true, known });
  });
  // Africa's Talking delivery reports are form-encoded callbacks and cannot carry custom headers, so
  // the secret rides in the query string (never logged by us: the route pattern is logged, not the URL).
  // Proxies do log URLs, so this callback takes its own secret when one is set (AT_WEBHOOK_SECRET).
  app.post('/v1/webhooks/sms/africastalking', async (c) => {
    const want = deps.config.atWebhookSecret ?? deps.config.webhookSecret;
    if (!want) throw new ApiError('forbidden', 'Webhooks are not configured');
    const a = Buffer.from(c.req.query('secret') ?? '');
    const b = Buffer.from(want);
    if (a.length !== b.length || !timingSafeEqual(a, b))
      throw new ApiError('unauthorized', 'Bad webhook secret');
    const form = await c.req.parseBody();
    const id = typeof form.id === 'string' ? form.id : '';
    if (!id) throw new ApiError('validation', 'Missing message id');
    const status = typeof form.status === 'string' ? form.status : undefined;
    const known = await deliverySvc.recordDelivery(id, parseAfricasTalkingStatus(status), {
      network:
        typeof form.networkCode === 'string' && form.networkCode ? form.networkCode : undefined,
      failureReason:
        typeof form.failureReason === 'string' && form.failureReason
          ? form.failureReason
          : undefined,
    });
    return c.json({ ok: true, known });
  });
  app.post('/v1/c/:token/rsvp', async (c) => {
    await cardWrites.check(`ip:${client(c)}`);
    await cardWrites.check(`t:${c.req.param('token').slice(0, 8)}`);
    const input = parse(
      z.object({ attending: z.boolean(), partySize: z.number().int().min(0).max(10) }),
      await body(c),
    );
    return c.json(await cardsSvc.rsvp(c.req.param('token'), input));
  });

  // ---- events
  app.get('/v1/events', async (c) =>
    c.json({ items: await eventsSvc.listForUser(c.get('userId')) }),
  );
  app.post('/v1/events', async (c) => {
    const ev = await eventsSvc.create(c.get('userId'), parse(eventBase, await body(c)));
    emitAnalytics(c, 'event_created', {
      country: ev.country,
      properties: { ...(ev.eventKind ? { event_kind: ev.eventKind.slice(0, 64) } : {}) },
    });
    if (ev.pledgesEnabled) {
      emitAnalytics(c, 'michango_enabled', { country: ev.country });
    }
    return c.json(ev, 201);
  });
  app.get('/v1/events/:id', async (c) =>
    c.json(await eventsSvc.get(c.req.param('id'), c.get('userId'))),
  );
  app.patch('/v1/events/:id', async (c) => {
    const patch = parse(
      eventBase
        .omit({ country: true, product: true })
        .partial()
        .extend({ status: z.enum(['draft', 'active', 'completed', 'archived']).optional() }),
      await body(c),
    );
    const id = c.req.param('id');
    const uid = c.get('userId');
    const prev = patch.pledgesEnabled === true ? await eventsSvc.get(id, uid) : null;
    const updated = await eventsSvc.update(id, uid, patch);
    if (prev && !prev.pledgesEnabled && updated.pledgesEnabled) {
      emitAnalytics(c, 'michango_enabled', { country: updated.country });
    }
    return c.json(updated);
  });
  app.delete('/v1/events/:id', async (c) => {
    await eventsSvc.remove(c.req.param('id'), c.get('userId'));
    return c.body(null, 204);
  });
  // ---- Kumbukumbu (ADR 050): owner and committee manage the couple's photos
  app.get('/v1/events/:id/memories', async (c) =>
    c.json(await memoriesSvc.list(c.req.param('id'), c.get('userId'))),
  );
  app.post('/v1/events/:id/memories', async (c) => {
    const form = await c.req.parseBody();
    const file = form.photo;
    if (!(file instanceof File))
      throw new ApiError('validation', 'Choose a photo', { field: 'photo' });
    const text = (k: string) => (typeof form[k] === 'string' ? (form[k] as string) : undefined);
    const m = await memoriesSvc.add(
      c.req.param('id'),
      c.get('userId'),
      new Uint8Array(await file.arrayBuffer()),
      { caption: text('caption'), takenOn: text('takenOn') },
    );
    return c.json(m, 201);
  });
  app.patch('/v1/memories/:mid', async (c) => {
    const patch = parse(
      z.object({
        caption: z.string().nullable().optional(),
        takenOn: z.string().nullable().optional(),
        sortOrder: z.number().int().min(0).max(10_000).optional(),
      }),
      await body(c),
    );
    return c.json(await memoriesSvc.update(c.req.param('mid'), c.get('userId'), patch));
  });
  app.post('/v1/events/:id/memories/send', async (c) => {
    const input = parse(
      z.object({ guestIds: z.array(z.string().uuid()).max(5000).optional() }),
      await body(c),
    );
    return c.json(
      await deliverySvc.sendMemories(c.req.param('id'), c.get('userId'), input.guestIds ?? 'all'),
    );
  });
  // The response carries the guest's link: it is never logged (routes are logged, not bodies).
  app.get('/v1/guests/:gid/memories-link', async (c) =>
    c.json(await deliverySvc.memoriesLink(c.req.param('gid'), c.get('userId'))),
  );
  app.delete('/v1/memories/:mid', async (c) => {
    await memoriesSvc.remove(c.req.param('mid'), c.get('userId'));
    return c.body(null, 204);
  });
  app.get('/v1/events/:id/memories/:mid/:size{thumb|medium|full}', async (c) => {
    await memoriesSvc.assertStaff(c.req.param('id'), c.get('userId'));
    const bytes = await memoriesSvc.photo(
      c.req.param('id'),
      c.req.param('mid'),
      c.req.param('size') as MemoryPhotoSize,
    );
    if (!bytes) throw new ApiError('not_found', 'Photo not found');
    return c.body(bytes, 200, PHOTO_HEADERS);
  });
  // ---- the console's activity feed, reports and test message (§7.7, §17.8)
  app.get('/v1/events/:id/activity', async (c) =>
    c.json(
      await reportSvc.activity(
        c.req.param('id'),
        c.get('userId'),
        Number(c.req.query('limit')) || undefined,
      ),
    ),
  );
  app.get('/v1/events/:id/report', async (c) =>
    c.json(await reportSvc.report(c.req.param('id'), c.get('userId'))),
  );
  // ---- message status (ADR 064): each guest's last message, sent / delivered / failed
  app.get('/v1/events/:id/messages', async (c) => {
    const status = c.req.query('status');
    const bucket = parse(z.enum(MESSAGE_BUCKETS).optional(), status || undefined);
    return c.json(await deliverySvc.messageStatus(c.req.param('id'), c.get('userId'), bucket));
  });
  // Which guests' numbers have WhatsApp, where the WhatsApp line can tell (ADR 064). Nothing is sent.
  app.post('/v1/events/:id/guests/whatsapp-check', async (c) => {
    const input = parse(
      z.object({
        guestIds: z.array(z.string().uuid()).min(1).max(2000).optional(),
        force: z.boolean().optional(),
      }),
      await body(c),
    );
    await whatsappChecks.check(`u:${c.get('userId')}`);
    return c.json(await deliverySvc.checkWhatsapp(c.req.param('id'), c.get('userId'), input));
  });
  app.post('/v1/events/:id/messages/test', async (c) => {
    const { channel } = parse(z.object({ channel: z.enum(['whatsapp', 'sms']) }), await body(c));
    await testSends.check(`u:${c.get('userId')}`);
    return c.json(await deliverySvc.sendTest(c.req.param('id'), c.get('userId'), channel));
  });
  // ---- gate (§7.6): join with link + PIN, offline bundle, scan sync
  app.post('/v1/gate/join', async (c) => {
    await gateJoins.check(`ip:${client(c)}`);
    const input = parse(
      z.object({
        code: z.string().min(4).max(20),
        pin: z.string().regex(/^\d{4,8}$/),
        deviceId: z.string().min(8).max(100),
        deviceName: z.string().max(60).optional(),
      }),
      await body(c),
    );
    const joined = await gateSvc.join(input);
    emitAnalytics(c, 'gate_scan_session_started');
    return c.json(joined);
  });
  app.post('/v1/events/:id/gate-links', async (c) =>
    c.json(await gateSvc.createLink(c.req.param('id'), c.get('userId')), 201),
  );
  app.delete('/v1/events/:id/gate-links', async (c) => {
    await gateSvc.revokeLinks(c.req.param('id'), c.get('userId'));
    return c.json({ ok: true });
  });
  app.get('/v1/events/:id/gate/bundle', async (c) => {
    const { body: bundle, etag } = await gateSvc.bundle(c.req.param('id'), actorOf(c));
    if (c.req.header('if-none-match') === etag) return c.body(null, 304, { etag });
    c.header('etag', etag);
    return c.json(bundle);
  });
  // The web console's gate monitor (§17.8): a signed-in owner or committee member, never a gate token.
  const consoleUser = (c: Context<Env>) => {
    if (c.get('gate')) throw new ApiError('forbidden', 'Gate agents use the gate app');
    return c.get('userId');
  };
  app.get('/v1/events/:id/gate/overview', async (c) =>
    c.json(await gateSvc.overview(c.req.param('id'), consoleUser(c))),
  );
  app.get('/v1/events/:id/gate/scans', async (c) =>
    c.json(await gateSvc.scans(c.req.param('id'), consoleUser(c))),
  );
  app.post('/v1/events/:id/gate/manual-checkin', async (c) => {
    const input = parse(
      z.object({
        guestId: z.string().uuid(),
        partySize: z.number().int().min(1).max(99),
        reason: z.string().max(300).nullish(),
      }),
      await body(c),
    );
    return c.json(
      await gateSvc.manualCheckIn(c.req.param('id'), consoleUser(c), input.guestId, input),
      201,
    );
  });
  app.get('/v1/events/:id/gate/admitted', async (c) =>
    c.json(await gateSvc.admitted(c.req.param('id'), actorOf(c))),
  );
  app.post('/v1/events/:id/gate/scans/sync', async (c) => {
    const input = parse(
      z.object({
        deviceId: z.string().min(8).max(100),
        scans: z
          .array(
            z.object({
              clientId: z.string().min(8).max(100),
              guestId: z.string().uuid().nullish(),
              result: z.enum([
                'ok',
                'duplicate',
                'invalid_sig',
                'wrong_event',
                'not_found',
                'manual_ok',
                'manual_denied',
              ]),
              partyAdmitted: z.number().int().min(0).max(99),
              scannedAt: z.coerce.date(),
              offline: z.boolean(),
              override: z.boolean().optional(),
              reason: z.string().max(200).nullish(),
            }),
          )
          .max(500),
      }),
      await body(c),
    );
    return c.json(await gateSvc.sync(c.req.param('id'), actorOf(c), input));
  });
  app.get('/v1/events/:id/public-key', async (c) => {
    await eventsSvc.role(c.req.param('id'), c.get('userId'));
    return c.json({ publicKey: await eventsSvc.publicKey(c.req.param('id')) });
  });

  // ---- members
  app.get('/v1/events/:id/members', async (c) =>
    c.json(await membersSvc.list(c.req.param('id'), c.get('userId'))),
  );
  app.post('/v1/events/:id/members', async (c) => {
    const input = parse(
      z.object({
        name: z.string().trim().min(2).max(80),
        phone,
        role: z.enum(['committee', 'gate']),
      }),
      await body(c),
    );
    return c.json(await membersSvc.invite(c.req.param('id'), c.get('userId'), input), 201);
  });
  app.delete('/v1/events/:id/members/:uid', async (c) => {
    await membersSvc.remove(c.req.param('id'), c.get('userId'), c.req.param('uid'));
    return c.body(null, 204);
  });

  // ---- guests
  app.get('/v1/events/:id/guests', async (c) => {
    const q = parse(
      z.object({
        q: z.string().max(80).optional(),
        status: z
          .enum([
            'created',
            'queued',
            'sent',
            'delivered',
            'opened',
            'confirmed',
            'declined',
            'checked_in',
          ])
          .optional(),
        cardKind: cardKindSchema.optional(),
        limit: z.coerce.number().int().min(1).max(200).optional(),
        cursor: z.string().max(400).optional(),
      }),
      c.req.query(),
    );
    return c.json(
      await guestsSvc.list(c.req.param('id'), c.get('userId'), {
        search: q.q,
        status: q.status,
        cardKind: q.cardKind,
        limit: q.limit,
        cursor: q.cursor,
      }),
    );
  });
  // Which guests get a printed card (ADR 042), many at once.
  app.post('/v1/events/:id/guests/print-card', async (c) => {
    const input = parse(
      z.object({ guestIds: z.array(z.string().uuid()).min(1).max(2000), printCard: z.boolean() }),
      await body(c),
    );
    return c.json(
      await guestsSvc.setPrintCard(
        c.req.param('id'),
        c.get('userId'),
        input.guestIds,
        input.printCard,
      ),
    );
  });
  app.post('/v1/events/:id/guests', async (c) => {
    const g = await guestsSvc.create(
      c.req.param('id'),
      c.get('userId'),
      parse(guestBase, await body(c)),
    );
    emitAnalytics(c, 'guests_added', { properties: { count_bucket: guestCountBucket(1) } });
    return c.json(g, 201);
  });
  app.post('/v1/events/:id/guests/import', async (c) => {
    const input = parse(
      z.object({
        csv: z.string().min(1).max(2_000_000),
        dryRun: z.boolean().optional(),
        defaultGroup: z.string().max(40).optional(),
        defaultCardKind: cardKindSchema.optional(),
      }),
      await body(c),
    );
    const res = await guestsSvc.import(c.req.param('id'), c.get('userId'), input);
    if (!input.dryRun && res.created > 0) {
      emitAnalytics(c, 'guests_added', {
        properties: { count_bucket: guestCountBucket(res.created) },
      });
    }
    return c.json(res);
  });
  app.post('/v1/events/:id/invitations/send', async (c) => {
    const input = parse(sendInputSchema, await body(c));
    if (new URL(c.req.url).searchParams.get('async') === '1' && deps.enqueueSend) {
      await eventsSvc.role(c.req.param('id'), c.get('userId')); // members only
      const jobId = await deps.enqueueSend({
        eventId: c.req.param('id'),
        userId: c.get('userId'),
        input,
      });
      emitAnalytics(c, 'cards_sent', {
        properties: { channel: input.channel === 'sms' ? 'sms' : 'whatsapp' },
      });
      return c.json({ queued: true, jobId }, 202);
    }
    const res = await deliverySvc.send(c.req.param('id'), c.get('userId'), input);
    if (res.sent > 0) {
      emitAnalytics(c, 'cards_sent', {
        properties: { channel: input.channel === 'sms' ? 'sms' : 'whatsapp' },
      });
    }
    return c.json(res);
  });
  // What a send would do, with nothing sent: the same audience rules as the send itself (ADR 041).
  app.post('/v1/events/:id/invitations/preview', async (c) =>
    c.json(
      await deliverySvc.preview(
        c.req.param('id'),
        c.get('userId'),
        parse(sendInputSchema, await body(c)),
      ),
    ),
  );
  app.post('/v1/events/:id/scheduled-sends', async (c) => {
    const input = parse(
      sendInputSchema.extend({ scheduledFor: z.string().datetime({ offset: true }) }),
      await body(c),
    );
    return c.json(
      await scheduledSvc.create(c.req.param('id'), c.get('userId'), {
        kind: input.kind ?? 'invite',
        cardKind: input.cardKind,
        target: input.target,
        channel: input.channel,
        scheduledFor: new Date(input.scheduledFor),
      }),
      201,
    );
  });
  app.get('/v1/events/:id/scheduled-sends', async (c) =>
    c.json({ items: await scheduledSvc.list(c.req.param('id'), c.get('userId')) }),
  );
  app.delete('/v1/events/:id/scheduled-sends/:sid', async (c) =>
    c.json(await scheduledSvc.cancel(c.req.param('id'), c.req.param('sid'), c.get('userId'))),
  );
  // ---- SMS reminders only (ADR 055): the customer's own text to their contacts, now or later
  const smsBody = z.string().max(1000);
  app.post('/v1/events/:id/sms/preview', async (c) => {
    const input = parse(
      z.object({ body: smsBody.optional().default(''), target: smsTargetSchema }),
      await body(c),
    );
    return c.json(await smsSvc.preview(c.req.param('id'), c.get('userId'), input));
  });
  app.post('/v1/events/:id/sms/campaigns', async (c) => {
    const input = parse(
      z.object({
        body: smsBody,
        target: smsTargetSchema,
        scheduleAt: z.string().datetime({ offset: true }).optional(),
      }),
      await body(c),
    );
    return c.json(
      await smsSvc.create(c.req.param('id'), c.get('userId'), {
        body: input.body,
        target: input.target,
        scheduleAt: input.scheduleAt ? new Date(input.scheduleAt) : undefined,
      }),
      201,
    );
  });
  app.get('/v1/events/:id/sms/campaigns', async (c) =>
    c.json({ items: await smsSvc.list(c.req.param('id'), c.get('userId')) }),
  );
  app.delete('/v1/events/:id/sms/campaigns/:cid', async (c) =>
    c.json(
      await smsSvc.cancel(
        c.req.param('id'),
        parse(z.string().uuid(), c.req.param('cid')),
        c.get('userId'),
      ),
    ),
  );
  app.post('/v1/events/:id/cards/pdf', async (c) => {
    const input = parse(
      z.object({
        format: z.enum(['a6', 'a5', 'a4x4', 'test']),
        guestIds: z.array(z.string().uuid()).min(1).max(1000).optional(),
        /** Bulk: every guest chosen for a printed card (ADR 042). */
        marked: z.boolean().optional(),
      }),
      await body(c),
    );
    const { bytes, filename } = await printSvc.pdf(c.req.param('id'), c.get('userId'), input);
    if (input.format !== 'test') {
      emitAnalytics(c, 'cards_sent', { properties: { channel: 'pdf' } });
    }
    return c.body(bytes as unknown as ArrayBuffer, 200, {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="${filename}"`,
      'cache-control': 'no-store',
    });
  });
  app.get('/v1/events/:id/invitations/stats', async (c) => {
    const id = c.req.param('id');
    const stats = await deliverySvc.stats(id, c.get('userId'));
    // money stays out of the numbers a gate agent can read (§2)
    if ((await eventsSvc.role(id, c.get('userId'))) === 'gate') return c.json(stats);
    return c.json({ ...stats, ...(await pledgeSvc.totals(id)) });
  });
  app.get('/v1/events/:id/pledges', async (c) =>
    c.json(await pledgeSvc.summary(c.req.param('id'), c.get('userId'))),
  );
  app.post('/v1/guests/:id/pledges', async (c) => {
    const input = parse(
      z.object({
        amount: z.number().int().min(0).max(100_000_000),
        note: z.string().max(200).nullish(),
        waived: z.boolean().optional(),
      }),
      await body(c),
    );
    return c.json(await pledgeSvc.upsertPledge(c.req.param('id'), c.get('userId'), input), 200);
  });
  app.post('/v1/payments/manual', async (c) => {
    const input = parse(
      z.object({
        guestId: z.string().uuid(),
        amount: z.number().int().min(1).max(100_000_000),
        method: z.enum(MANUAL_METHODS),
        reference: z.string().trim().max(60).optional(),
        note: z.string().trim().max(200).optional(),
      }),
      await body(c),
    );
    return c.json(await pledgeSvc.recordManual(c.get('userId'), input), 201);
  });
  // ---- audit trail and personal data rights (§9)
  app.get('/v1/events/:id/audit', async (c) =>
    c.json(
      await auditSvc.list(c.req.param('id'), c.get('userId'), {
        limit: Number(c.req.query('limit')) || undefined,
        before: c.req.query('before') || undefined,
      }),
    ),
  );
  app.get('/v1/guests/:id/export', async (c) =>
    c.json(await privacySvc.exportGuest(c.req.param('id'), c.get('userId'))),
  );
  app.post('/v1/guests/:id/erase', async (c) => {
    await privacySvc.eraseGuest(c.req.param('id'), c.get('userId'));
    return c.body(null, 204);
  });
  app.post('/v1/events/:id/pledges/reminders', async (c) => {
    const input = parse(
      z.object({ guestIds: z.array(z.string().uuid()).min(1).max(200) }),
      await body(c),
    );
    return c.json(
      await deliverySvc.sendPledgeReminders(c.req.param('id'), c.get('userId'), input.guestIds),
    );
  });
  app.get('/v1/events/:id/payments', async (c) =>
    c.json(await pledgeSvc.listPayments(c.req.param('id'), c.get('userId'))),
  );
  app.get('/v1/events/:id/exports/:kind', async (c) => {
    const kind = c.req.param('kind').replace(/\.csv$/, '');
    if (kind !== 'pledges' && kind !== 'payments')
      throw new ApiError('not_found', 'Unknown export');
    const csv = await pledgeSvc.exportCsv(c.req.param('id'), c.get('userId'), kind);
    return c.body(csv, 200, {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${kind}.csv"`,
      'cache-control': 'no-store',
    });
  });
  // ---- pay from the card and the aggregator webhook
  app.post('/v1/c/:token/pay', async (c) => {
    await payStarts.check(`ip:${client(c)}`);
    await payStarts.check(`t:${c.req.param('token').slice(0, 8)}`);
    const input = parse(
      z.object({
        amount: z.number().int(),
        phone: z.string().min(1).max(30),
        method: z.enum(MOBILE_METHODS),
      }),
      await body(c),
    );
    const key = c.req.header('idempotency-key') ?? '';
    return c.json(await pledgeSvc.startPayment(c.req.param('token'), input, key), 201);
  });
  app.get('/v1/payments/:reference/status', async (c) => {
    await payReads.check(`ip:${client(c)}`);
    return c.json(await pledgeSvc.paymentStatus(c.req.param('reference')));
  });
  app.post('/v1/payments/webhook/:provider', async (c) => {
    const raw = await c.req.text();
    const headers: Record<string, string> = {};
    c.req.raw.headers.forEach((v, k) => (headers[k.toLowerCase()] = v));
    return c.json(
      await pledgeSvc.webhook(c.req.param('provider'), raw, headers, (p, ev) =>
        billingSvc.applyOutcome(p, ev),
      ),
    );
  });
  // ---- what the host pays for: card bundles and SMS / WhatsApp packs (ADR 042)
  app.get('/v1/events/:id/billing', async (c) =>
    c.json(await billingSvc.eventBilling(c.req.param('id'), c.get('userId'))),
  );
  app.post('/v1/events/:id/billing/orders', async (c) => {
    const input = parse(
      z.object({
        cards: z.number().int().min(1).max(10_000).optional(),
        packKey: z.string().min(1).max(24).optional(),
        method: z.enum(['mobile', 'manual']),
        phone: z.string().min(1).max(30).optional(),
        mobileMethod: z.enum(MOBILE_METHODS).optional(),
      }),
      await body(c),
    );
    const key = c.req.header('idempotency-key') ?? '';
    return c.json(await billingSvc.order(c.req.param('id'), c.get('userId'), input, key), 201);
  });
  app.get('/v1/events/:id/billing/orders/:pid', async (c) =>
    c.json(
      await billingSvc.status(
        c.req.param('id'),
        c.get('userId'),
        parse(z.string().uuid(), c.req.param('pid')),
      ),
    ),
  );
  app.post('/v1/events/:id/billing/orders/:pid/cancel', async (c) =>
    c.json(
      await billingSvc.cancel(
        c.req.param('id'),
        c.get('userId'),
        parse(z.string().uuid(), c.req.param('pid')),
      ),
    ),
  );
  // PDPA requests (ADR 012): a customer files them from Akaunti, staff resolve them in /ops/requests.
  app.post('/v1/me/data-requests', async (c) => {
    const { kind } = parse(z.object({ kind: z.enum(['export', 'deletion']) }), await body(c));
    return c.json(await opsSvc.fileRequest(c.get('userId'), kind), 201);
  });

  // ---- staff (ops) panel (ADR 012). Staff levels and the audit log are enforced in OpsService.
  // Every /v1/ops route first needs an active staff member whose session passed the second factor
  // (ADR 040), before any input is read; the services check the same again with the exact level.
  app.use('/v1/ops/*', async (c, next) => {
    await requireStaff(deps.db, staff(c));
    await next();
  });
  const idParam = (c: Context) => parse(z.string().uuid(), c.req.param('id'));
  app.get('/v1/ops/overview', async (c) => c.json(await opsSvc.overview(staff(c))));
  app.get('/v1/ops/organizers', async (c) => c.json(await opsSvc.listOrganizers(staff(c))));
  app.patch('/v1/ops/organizers/:id/status', async (c) => {
    const input = parse(
      z.object({ status: z.enum(['active', 'suspended']), reason: z.string().max(500) }),
      await body(c),
    );
    return c.json(await opsSvc.setUserStatus(staff(c), idParam(c), input.status, input.reason));
  });
  app.get('/v1/ops/events', async (c) => c.json(await opsSvc.listEvents(staff(c))));
  app.patch('/v1/ops/events/:id/plan', async (c) => {
    const { plan } = parse(z.object({ plan: z.enum(['free', 'paid']) }), await body(c));
    return c.json(await opsSvc.setEventPlan(staff(c), idParam(c), plan));
  });
  app.get('/v1/ops/usage', async (c) => c.json(await opsSvc.usage(staff(c))));
  app.get('/v1/ops/sms-customers', async (c) => c.json(await smsSvc.opsCustomers(staff(c))));
  app.get('/v1/ops/pricing', async (c) => c.json(await billingSvc.opsCatalog(staff(c))));
  app.put('/v1/ops/pricing', async (c) =>
    c.json(await billingSvc.saveCatalog(staff(c), await body(c))),
  );
  app.get('/v1/ops/purchases', async (c) => {
    const status = parse(
      z.enum(['pending', 'paid', 'failed', 'cancelled']).optional(),
      c.req.query('status') || undefined,
    );
    return c.json(await billingSvc.opsListPurchases(staff(c), { status }));
  });
  app.post('/v1/ops/purchases/:id/paid', async (c) => {
    const { note } = parse(z.object({ note: z.string().max(500) }), await body(c));
    return c.json(await billingSvc.opsMarkPaid(staff(c), idParam(c), note));
  });
  app.get('/v1/ops/events/:id/billing', async (c) =>
    c.json(await billingSvc.opsEventBilling(staff(c), idParam(c))),
  );
  app.post('/v1/ops/events/:id/grants', async (c) => {
    const n = z.number().int().min(0).max(100_000);
    const input = parse(
      z.object({ cards: n, messages: n, note: z.string().max(500) }),
      await body(c),
    );
    return c.json(await billingSvc.opsGrant(staff(c), idParam(c), input), 201);
  });
  // Kumbukumbu (ADR 050): how many photos an event may hold
  app.patch('/v1/ops/events/:id/memories-limit', async (c) => {
    const input = parse(
      z.object({ limit: z.number().int().min(1).max(200), note: z.string().max(500) }),
      await body(c),
    );
    return c.json(await memoriesSvc.opsSetLimit(staff(c), idParam(c), input.limit, input.note));
  });
  app.get('/v1/ops/lookup', async (c) => {
    const { q } = parse(z.object({ q: z.string().max(100) }), c.req.query());
    return c.json(await opsSvc.lookup(staff(c), q));
  });
  app.post('/v1/ops/reveal-phone', async (c) => {
    const input = parse(
      z.object({
        kind: z.enum(['guest', 'organizer']),
        id: z.string().uuid(),
        reason: z.string().max(500),
      }),
      await body(c),
    );
    return c.json(
      await opsSvc.revealPhone(staff(c), { kind: input.kind, id: input.id }, input.reason),
    );
  });
  app.get('/v1/ops/audit', async (c) => c.json(await opsSvc.listAudit(staff(c))));
  app.get('/v1/ops/data-requests', async (c) => c.json(await opsSvc.listRequests(staff(c))));
  app.post('/v1/ops/data-requests/:id/resolve', async (c) => {
    const input = parse(
      z.object({ status: z.enum(['done', 'rejected']), note: z.string().max(500).default('') }),
      await body(c),
    );
    return c.json(await opsSvc.resolveRequest(staff(c), idParam(c), input.status, input.note));
  });
  // ---- staff: launch-gate numbers per country (Phase 5, docs/ops/kenya-pilot-runbook.md)
  app.get('/v1/ops/pilot-metrics', async (c) => {
    const q = parse(
      z.object({
        country: z.enum(['TZ', 'KE', 'all']).optional(),
        days: z.coerce.number().int().min(1).max(365).optional(),
      }),
      c.req.query(),
    );
    return c.json(await pilotSvc.report(staff(c), q));
  });
  app.get('/v1/ops/growth-report', async (c) => {
    const q = parse(
      z.object({
        country: z.enum(['TZ', 'KE', 'UG', 'all']).optional(),
        weeks: z.coerce.number().int().min(1).max(52).optional(),
      }),
      c.req.query(),
    );
    return c.json(await growthReportSvc.report(staff(c), q));
  });
  // ---- staff: SMS and WhatsApp provider settings (ADR 031, admin staff only)
  const routeParam = (c: Context) => parse(z.enum(MESSAGING_ROUTES), c.req.param('route'));
  app.get('/v1/ops/messaging', async (c) => c.json(await messagingSvc.view(staff(c))));
  app.put('/v1/ops/messaging/:route', async (c) => {
    const input = parse(
      z.object({
        provider: z.string().min(1).max(40),
        fields: z.record(z.string().max(2000)).default({}),
      }),
      await body(c),
    );
    return c.json(await messagingSvc.save(staff(c), routeParam(c), input));
  });
  app.delete('/v1/ops/messaging/:route', async (c) =>
    c.json(await messagingSvc.reset(staff(c), routeParam(c))),
  );
  app.post('/v1/ops/messaging/whatsapp/test-connection', async (c) => {
    const raw = await body(c).catch(() => ({}));
    const input = parse(
      z.object({ fields: z.record(z.string().max(2000)).optional() }).optional(),
      raw,
    );
    return c.json(await messagingSvc.testWhatsAppCloudConnection(staff(c), input));
  });
  app.post('/v1/ops/messaging/:route/test', async (c) => {
    const { to } = parse(z.object({ to: phone }), await body(c));
    return c.json(await messagingSvc.test(staff(c), routeParam(c), to));
  });
  app.post('/v1/ops/messaging/import-env', async (c) =>
    c.json(await messagingSvc.importFromEnvironment(staff(c))),
  );

  // ---- staff: payment gateway settings (ADR 036, admin staff only)
  const paymentRouteParam = (c: Context) => parse(z.enum(PAYMENT_ROUTES), c.req.param('route'));
  // Sign-in codes (ADR 049): SMS or Firebase Phone Auth, and the Firebase project. Admin staff only.
  app.get('/v1/ops/signin-settings', async (c) => c.json(await signInSettingsSvc.view(staff(c))));
  app.put('/v1/ops/signin-settings', async (c) => {
    const input = parse(
      z.object({
        provider: z.enum(SIGNIN_PROVIDERS),
        fields: z.record(z.string().max(300)).default({}),
        anyCountry: z.boolean().optional(),
      }),
      await body(c),
    );
    return c.json(await signInSettingsSvc.save(staff(c), input));
  });
  app.delete('/v1/ops/signin-settings', async (c) =>
    c.json(await signInSettingsSvc.reset(staff(c))),
  );
  app.post('/v1/ops/signin-settings/test', async (c) =>
    c.json(await signInSettingsSvc.test(staff(c))),
  );
  app.get('/v1/ops/payment-settings', async (c) => c.json(await paymentSettingsSvc.view(staff(c))));
  app.put('/v1/ops/payment-settings/:route', async (c) => {
    const input = parse(
      z.object({
        provider: z.string().min(1).max(40),
        fields: z.record(z.string().max(2000)).default({}),
      }),
      await body(c),
    );
    return c.json(await paymentSettingsSvc.save(staff(c), paymentRouteParam(c), input));
  });
  app.delete('/v1/ops/payment-settings/:route', async (c) =>
    c.json(await paymentSettingsSvc.reset(staff(c), paymentRouteParam(c))),
  );
  app.post('/v1/ops/payment-settings/:route/test', async (c) =>
    c.json(await paymentSettingsSvc.test(staff(c), paymentRouteParam(c))),
  );

  // ---- prices for cards and messages (ADR 042): public, for the /bei page
  app.get('/v1/pricing', async (c) => {
    c.header('cache-control', 'public, max-age=60');
    return c.json(await billingSvc.publicCatalog());
  });

  // ---- the Android app from our own domain (ADR 047): public to download, admin staff upload it
  app.get('/v1/app/android', async (c) => {
    c.header('cache-control', 'public, max-age=60');
    const meta = await appReleaseSvc.current();
    if (!meta) throw new ApiError('not_found', 'No app yet');
    return c.json(meta);
  });
  app.get('/v1/app/android.apk', async (c) => {
    const file = await appReleaseSvc.file();
    if (!file) throw new ApiError('not_found', 'No app yet');
    const etag = `"${file.meta.sha256}"`;
    const headers: Record<string, string> = {
      'content-type': 'application/vnd.android.package-archive',
      'content-disposition': `attachment; filename="kadi-sasa-${file.meta.version}.apk"`,
      etag,
      'cache-control': 'public, max-age=300',
      'x-content-type-options': 'nosniff',
    };
    if (c.req.header('if-none-match') === etag) return c.body(null, 304, headers);
    headers['content-length'] = String(file.meta.size);
    emitAnalytics(c, 'gate_app_installed', { properties: { channel: 'apk' } });
    return c.body(Readable.toWeb(file.stream()) as ReadableStream, 200, headers);
  });
  app.get('/v1/ops/app/android', async (c) => {
    await requireStaff(deps.db, staff(c));
    return c.json({ release: await appReleaseSvc.current() });
  });
  app.put('/v1/ops/app/android', async (c) => {
    const version = c.req.query('version') ?? '';
    const bytes = new Uint8Array(await c.req.arrayBuffer());
    return c.json(await appReleaseSvc.upload(staff(c), bytes, version));
  });
  app.delete('/v1/ops/app/android', async (c) => {
    await appReleaseSvc.remove(staff(c));
    return c.json({ release: null });
  });
  // ---- business branding (ADR 036): public to read, admin staff only to change
  app.get('/v1/branding', async (c) => {
    c.header('cache-control', 'public, max-age=60');
    return c.json(await brandingSvc.publicView());
  });
  const serveBrandImage = (
    c: Context,
    file: Awaited<ReturnType<typeof brandingSvc.logo>>,
    missingMessage: string,
  ) => {
    if (!file) return c.json({ error: { code: 'not_found', message: missingMessage } }, 404);
    const versioned = c.req.query('v') === String(file.version);
    const headers: Record<string, string> = {
      'content-type': file.mime,
      etag: file.etag,
      'cache-control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      'x-content-type-options': 'nosniff',
      'content-disposition': 'inline',
      'content-security-policy':
        "default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'none'; sandbox",
      'strict-transport-security': 'max-age=63072000; includeSubDomains',
      'referrer-policy': 'no-referrer',
      'x-frame-options': 'DENY',
      'cross-origin-resource-policy': 'cross-origin',
    };
    if (c.req.header('if-none-match') === file.etag) return c.body(null, 304, headers);
    return c.body(new Uint8Array(file.body), 200, headers);
  };
  app.get('/v1/branding/logo', async (c) =>
    serveBrandImage(c, await brandingSvc.logo(), 'No logo'),
  );
  app.get('/v1/branding/favicon', async (c) =>
    serveBrandImage(c, await brandingSvc.favicon(), 'No favicon'),
  );
  const brandingInput = z.object({
    businessName: z.string().max(200),
    tagline: z.string().max(400).default(''),
    primary: z.string().max(20).nullable(),
    accent: z.string().max(20).nullable(),
    fontBody: z.enum(BODY_FONT_KEYS),
    fontDisplay: z.enum(DISPLAY_FONT_KEYS),
  });
  app.get('/v1/ops/branding', async (c) => c.json(await brandingSvc.view(staff(c))));
  app.put('/v1/ops/branding', async (c) =>
    c.json(await brandingSvc.save(staff(c), parse(brandingInput, await body(c)))),
  );
  const brandImageBody = z.object({ mime: z.string().max(40), data: z.string().max(400_000) });
  app.put('/v1/ops/branding/logo', async (c) =>
    c.json(await brandingSvc.setLogo(staff(c), parse(brandImageBody, await body(c)))),
  );
  app.delete('/v1/ops/branding/logo', async (c) => c.json(await brandingSvc.removeLogo(staff(c))));
  app.put('/v1/ops/branding/favicon', async (c) =>
    c.json(await brandingSvc.setFavicon(staff(c), parse(brandImageBody, await body(c)))),
  );
  app.delete('/v1/ops/branding/favicon', async (c) =>
    c.json(await brandingSvc.removeFavicon(staff(c))),
  );
  // ---- many guests at once (undo a delete, move to a group) and one guest's history
  const guestIds = z.array(z.string().uuid()).min(1).max(2000);
  app.post('/v1/guests/restore', async (c) => {
    const input = parse(z.object({ guestIds }), await body(c));
    return c.json(await guestsSvc.restore(input.guestIds, c.get('userId')));
  });
  app.post('/v1/guests/group', async (c) => {
    const input = parse(z.object({ guestIds, group: z.string().max(60) }), await body(c));
    return c.json(await guestsSvc.setGroup(input.guestIds, input.group, c.get('userId')));
  });
  app.post('/v1/guests/:id/notes', async (c) => {
    const input = parse(z.object({ note: z.string().trim().min(1).max(500) }), await body(c));
    return c.json(await guestsSvc.addNote(c.req.param('id'), c.get('userId'), input.note), 201);
  });
  app.get('/v1/guests/:id/history', async (c) =>
    c.json(await guestsSvc.history(c.req.param('id'), c.get('userId'))),
  );
  app.get('/v1/guests/:id/messages', async (c) =>
    c.json(await guestsSvc.messages(c.req.param('id'), c.get('userId'))),
  );
  app.get('/v1/guests/:id', async (c) =>
    c.json(await guestsSvc.detail(c.req.param('id'), c.get('userId'))),
  );
  app.patch('/v1/guests/:id', async (c) =>
    c.json(
      await guestsSvc.update(
        c.req.param('id'),
        c.get('userId'),
        parse(guestBase.partial(), await body(c)),
      ),
    ),
  );
  app.delete('/v1/guests/:id', async (c) => {
    await guestsSvc.remove(c.req.param('id'), c.get('userId'));
    return c.body(null, 204);
  });
  app.post('/v1/guests/:id/reissue', async (c) =>
    c.json(await guestsSvc.reissue(c.req.param('id'), c.get('userId'))),
  );
  app.get('/v1/guests/:id/qr', async (c) =>
    c.json(await guestsSvc.qrToken(c.req.param('id'), c.get('userId'))),
  );

  app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Route not found' } }, 404));
  app.onError((err, c) => {
    if (err instanceof ApiError) return c.json(err.toJSON(), err.status as 400);
    if (err instanceof ZodError)
      return c.json(new ApiError('validation', 'Invalid input').toJSON(), 400);
    // Never log tokens, OTPs, keys or full phone numbers (§12): only the message.
    console.error(JSON.stringify({ level: 'error', msg: safeErrorMessage(err) }));
    deps.reportError?.(err);
    return c.json(new ApiError('internal', 'Internal server error').toJSON(), 500);
  });

  return app;
}
