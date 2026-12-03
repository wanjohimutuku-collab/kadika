import type {
  OpsSmsCustomer,
  SmsCampaignInput,
  SmsCampaignPreview,
  SmsCampaignView,
  SmsEventInput,
  SmsTarget,
} from '@harusi/schemas/sms';
import type {
  MessagingRoute,
  MessagingSettingsInput,
  MessagingSettingsView,
} from '@harusi/schemas/messaging-settings';
import type {
  PaymentRoute,
  PaymentSettingsInput,
  PaymentSettingsView,
} from '@harusi/schemas/payment-settings';
import type {
  SignInSettingsInput,
  SignInSettingsView,
  SignInTestResult,
} from '@harusi/schemas/signin-settings';
import type { BrandingInput, BrandingView, PublicBranding } from '@harusi/schemas/branding';
import type {
  Allowance,
  BillingOrderInput,
  EventBillingView,
  OpsEventBilling,
  OpsPurchase,
  PricingCatalog,
  PricingView,
  PurchaseStatus,
  PurchaseView,
} from '@harusi/schemas/billing';
import type {
  Country,
  EventInput,
  GuestInput,
  ManualPaymentInput,
  PaymentMethod,
  PilotMetrics,
  RsvpInput,
} from '@harusi/schemas';
import type {
  Activity,
  AndroidRelease,
  AuditEntry,
  CardView,
  EventReport,
  GateLink,
  GateOverview,
  GrowthReport,
  Guest,
  GuestQuery,
  ImportOptions,
  ImportResult,
  ImportRowInput,
  Member,
  MessageLogEntry,
  MessageStatusList,
  WhatsappCheckResult,
  Payment,
  PaymentStart,
  PaymentStatusView,
  PledgeSummaryView,
  AuditPage,
  ScanEntry,
  SendJob,
  SendPreview,
  SendRequest,
  Session,
  SignupAttribution,
  AuthConfig,
  WeddingEvent,
  DataRequest,
  OpsAuditEntry,
  OpsEvent,
  OpsLookupResult,
  OpsOrganizer,
  OpsOverview,
  OpsUsage,
  GuestMemoriesView,
  MemoriesAdminView,
  Memory,
  MemoryMessage,
  MemoryUpload,
  MemoryPhotoSize,
  PositiveReaction,
  WhatsAppCloudConnectionResult,
} from './types';

/**
 * One method per §8 endpoint (plus read models the console needs). `MockRepository` and
 * `HttpRepository` both implement it, so swapping is a one-line change in `apps/web/src/lib/repo.ts`.
 * All amounts are whole units of the event's `currency`; all dates ISO-8601 UTC.
 */
export interface Repository {
  // Auth — POST /v1/auth/otp/request, /verify, /refresh
  /**
   * `fallback`: Firebase would not send the code, so ask for our own SMS code instead (ADR 048).
   * `language`: the visitor's site or app language, which the SMS is written in.
   */
  requestOtp(
    phoneE164: string,
    opts?: { fallback?: boolean; language?: 'sw' | 'en' },
  ): Promise<{ resendAfterSeconds: number }>;
  verifyOtp(phoneE164: string, code: string, attribution?: SignupAttribution): Promise<Session>;
  /** GET /v1/auth/config: our own SMS code or Firebase Phone Auth (ADR 048). */
  getAuthConfig(): Promise<AuthConfig>;
  /**
   * POST /v1/auth/firebase/start: asked before Firebase is told to text a code, so Firebase codes
   * spend the same per-IP, per-number and hourly budget as SMS codes. Returns the number in E.164.
   */
  startFirebaseSignIn(phone: string): Promise<{ phone: string }>;
  /**
   * POST /v1/auth/firebase: trades a Firebase ID token from a phone sign-in for our session. Same
   * result as `verifyOtp`, including `needsSecondFactor` for staff.
   */
  signInWithFirebase(idToken: string, attribution?: SignupAttribution): Promise<Session>;
  /**
   * Staff only (ADR 040): second step after the SMS code — POST /v1/auth/staff/totp/verify with the
   * authenticator code. The first good code also completes the authenticator setup.
   */
  verifyStaffSecondFactor(code: string): Promise<Session>;
  /** Staff without an authenticator yet: a new secret and its `otpauth://` link for the QR code. */
  startStaffEnrolment(): Promise<{ secret: string; otpauthUrl: string }>;
  getSession(): Promise<Session | null>;
  signOut(): Promise<void>;
  updateProfile(patch: { name: string }): Promise<Session>;
  requestDataExport(): Promise<{ requestedAt: string }>;
  requestAccountDeletion(): Promise<{ requestedAt: string }>;

  // Events — GET/POST /v1/events, GET/PATCH /v1/events/:id
  listEvents(): Promise<WeddingEvent[]>;
  getEvent(eventId: string): Promise<WeddingEvent>;
  createEvent(input: EventInput): Promise<WeddingEvent>;
  updateEvent(eventId: string, patch: Partial<WeddingEvent>): Promise<WeddingEvent>;
  archiveEvent(eventId: string): Promise<WeddingEvent>;
  deleteEvent(eventId: string): Promise<void>;

  // Members — POST /v1/events/:id/members, DELETE …/members/:uid
  listMembers(eventId: string): Promise<Member[]>;
  inviteMember(
    eventId: string,
    input: { name: string; phoneE164: string; role: 'committee' | 'gate' },
  ): Promise<Member>;
  revokeMember(eventId: string, memberId: string): Promise<Member>;
  createGateLink(eventId: string): Promise<GateLink>;

  // Guests — GET/POST /v1/events/:id/guests, POST …/import, PATCH/DELETE /v1/guests/:id, POST …/reissue
  listGuests(eventId: string, query?: GuestQuery): Promise<Guest[]>;
  listGroups(eventId: string): Promise<string[]>;
  getGuest(guestId: string): Promise<Guest>;
  createGuest(eventId: string, input: GuestInput): Promise<Guest>;
  updateGuest(guestId: string, patch: Partial<GuestInput>): Promise<Guest>;
  deleteGuests(guestIds: string[]): Promise<{ deleted: number }>;
  /** Undo for a soft delete (snackbar "Tendua"). */
  restoreGuests(guestIds: string[]): Promise<{ restored: number }>;
  setGuestsGroup(guestIds: string[], group: string): Promise<{ updated: number }>;
  /** Chooses who gets a printed card (ADR 042): POST /v1/events/:id/guests/print-card. Free. */
  setPrintCard(
    eventId: string,
    guestIds: string[],
    printCard: boolean,
  ): Promise<{ updated: number }>;
  importGuests(
    eventId: string,
    rows: ImportRowInput[],
    idempotencyKey: string,
    options?: ImportOptions,
  ): Promise<ImportResult>;
  reissueGuest(guestId: string): Promise<Guest>;
  addGuestNote(guestId: string, note: string): Promise<AuditEntry>;
  listGuestMessages(guestId: string): Promise<MessageLogEntry[]>;
  listGuestAudit(guestId: string): Promise<AuditEntry[]>;
  /** Mock-only helper for the console's "show card" links. The real API never exposes raw tokens. */
  getGuestCardLink(guestId: string): Promise<{ url: string; shortUrl: string }>;

  // Invitations — POST /v1/events/:id/invitations/send, GET …/invitations/stats
  previewSend(
    eventId: string,
    req: Omit<SendRequest, 'idempotencyKey' | 'scheduleAt'>,
  ): Promise<SendPreview>;
  sendInvitations(eventId: string, req: SendRequest): Promise<SendJob>;
  getSendJob(jobId: string): Promise<SendJob>;
  retryFailed(jobId: string): Promise<SendJob>;
  /** Sends that wait for their time or recently ran, soonest first (ADR 030). Same shape as a job. */
  listScheduledSends(eventId: string): Promise<SendJob[]>;
  /** Stops a send that has not started. Rejects with `conflict` once it is running or done. */
  cancelScheduledSend(eventId: string, jobId: string): Promise<void>;
  sendTestMessage(eventId: string, channel: 'whatsapp' | 'sms'): Promise<{ to: string }>;
  /** Each guest's last message, as sent / delivered / failed — GET /v1/events/:id/messages (ADR 064). */
  listMessageStatus(eventId: string): Promise<MessageStatusList>;
  /**
   * Looks up which guests' numbers have WhatsApp, so "Auto" sends skip WhatsApp for the rest. Unchecked
   * numbers only unless `force`. Nothing is sent. POST /v1/events/:id/guests/whatsapp-check.
   */
  checkWhatsappNumbers(
    eventId: string,
    opts?: { guestIds?: string[]; force?: boolean },
  ): Promise<WhatsappCheckResult>;
  listActivity(eventId: string, limit?: number): Promise<Activity[]>;

  // Cards — POST /v1/events/:id/cards/pdf
  requestCardsPdf(
    eventId: string,
    opts: {
      format: 'A6' | 'A5';
      layout: 'single' | 'a4-4up' | 'test-sheet';
      guestIds?: string[];
      /** Bulk: everyone chosen for a printed card. New cards are generated (charged) once (ADR 042). */
      marked?: boolean;
    },
  ): Promise<Blob>;

  // Gate — GET …/gate/bundle, POST …/gate/scans/sync (web console: monitor + manual check-in)
  getGateOverview(eventId: string): Promise<GateOverview>;
  listScans(eventId: string): Promise<ScanEntry[]>;
  manualCheckIn(
    eventId: string,
    guestId: string,
    input: { partySize: number; reason?: string },
  ): Promise<ScanEntry>;

  // Pledges & payments — GET …/pledges, POST /v1/guests/:id/pledges, POST /v1/payments/manual
  upsertPledge(guestId: string, amount: number, note?: string): Promise<Guest>;
  recordManualPayment(
    eventId: string,
    input: ManualPaymentInput,
    idempotencyKey: string,
  ): Promise<Payment>;
  listPayments(eventId: string): Promise<Payment[]>;
  /** Every guest's pledge, paid and balance plus the event totals (committee and owner only). */
  getPledgeSummary(eventId: string): Promise<PledgeSummaryView>;
  /** The event's audit trail, newest first (owner only). */
  listAuditLog(eventId: string, before?: string): Promise<AuditPage>;
  sendPledgeReminders(eventId: string, guestIds: string[]): Promise<{ queued: number }>;

  // Reports
  getReport(eventId: string): Promise<EventReport>;
  exportCsv(
    eventId: string,
    kind: 'guests' | 'pledges' | 'payments' | 'scans' | 'report',
  ): Promise<Blob>;

  // Billing (ADR 042) — what the host pays for: card bundles and SMS / WhatsApp packs
  /** Allowance, usage, prices in the event's currency and past orders. Owner and committee. */
  getBilling(eventId: string): Promise<EventBillingView>;
  /** Owner only. `mobile` sends a payment prompt to the phone; `manual` waits for staff to confirm. */
  orderBilling(
    eventId: string,
    input: BillingOrderInput,
    idempotencyKey: string,
  ): Promise<PurchaseView>;
  getPurchase(eventId: string, purchaseId: string): Promise<PurchaseView>;
  cancelPurchase(eventId: string, purchaseId: string): Promise<PurchaseView>;

  // SMS reminders only (ADR 055) — a customer with no cards: contacts are guests, texts are their own
  /** Starts an SMS-only account (POST /v1/events with `product: 'sms'`). */
  createSmsEvent(input: SmsEventInput): Promise<WeddingEvent>;
  /** Who a text would reach, its SMS parts and the credits it needs. Nothing is sent. */
  previewSmsCampaign(
    eventId: string,
    input: { body: string; target: SmsTarget },
  ): Promise<SmsCampaignPreview>;
  /** Sends now, or later with `scheduleAt`. Refused with `payment_required` when credits are short. */
  sendSmsCampaign(
    eventId: string,
    input: SmsCampaignInput,
    idempotencyKey: string,
  ): Promise<SmsCampaignView>;
  /** Newest first. */
  listSmsCampaigns(eventId: string): Promise<SmsCampaignView[]>;
  /** Stops a scheduled text; `conflict` once it has started. */
  cancelSmsCampaign(eventId: string, campaignId: string): Promise<SmsCampaignView>;
  /** Staff: every SMS-only customer with credits and usage. */
  opsListSmsCustomers(): Promise<OpsSmsCustomer[]>;

  // Kumbukumbu (ADR 050) — the couple's photos for their guests; owner and committee manage them
  listMemories(eventId: string): Promise<MemoriesAdminView>;
  /** `photo` is a Blob on the web, or `{ uri, name, type }` from the React Native image picker. */
  addMemory(
    eventId: string,
    photo: MemoryUpload,
    input: { caption?: string; takenOn?: string },
  ): Promise<Memory>;
  updateMemory(
    memoryId: string,
    patch: { caption?: string | null; takenOn?: string | null; sortOrder?: number },
  ): Promise<Memory>;
  deleteMemory(memoryId: string): Promise<void>;
  /** The photo for the console (it needs the Bearer token, so it is fetched, not linked). */
  fetchMemoryPhoto(eventId: string, memoryId: string, size: MemoryPhotoSize): Promise<Blob>;
  /** Sends each guest (all with a phone, or these) their own link; one message credit each. */
  sendMemories(
    eventId: string,
    guestIds?: string[],
  ): Promise<{ sent: number; failed: number; skipped: number }>;
  /** The guest's own link and a wa.me link the host opens on their phone (free). */
  getMemoriesLink(guestId: string): Promise<{ url: string; waUrl: string | null }>;
  /** Public: the guest's page by card token. */
  getGuestMemories(token: string): Promise<GuestMemoriesView>;
  /** Public: toggle a positive reaction on a memory photo using a guest's card token. */
  toggleMemoryReaction(
    token: string,
    memoryId: string,
    reaction: PositiveReaction,
  ): Promise<{ reactions: Record<PositiveReaction, number>; myReactions: PositiveReaction[] }>;
  /** Public: post a short congratulatory message on a memory photo (≤ 140 chars). */
  addMemoryMessage(token: string, memoryId: string, body: string): Promise<MemoryMessage>;
  /** Staff with the `plan` permission: how many photos the event may hold. */
  opsSetMemoriesLimit(eventId: string, limit: number, note: string): Promise<{ limit: number }>;

  // Guest card (public) — GET /v1/c/:token, POST …/rsvp, POST …/pay
  getCard(token: string): Promise<CardView>;
  rsvp(token: string, input: RsvpInput, idempotencyKey: string): Promise<CardView>;
  startPayment(
    token: string,
    input: { amount: number; phoneE164: string; method: PaymentMethod },
    idempotencyKey: string,
  ): Promise<PaymentStart>;
  getPaymentStatus(reference: string): Promise<PaymentStatusView>;
  /** Short link `/s/:code` → card token. */
  resolveShortCode(code: string): Promise<{ token: string }>;

  // Staff (ops) panel — the business's own employees only (users.role_global = 'admin'). Every call that
  // exposes personal data is written to the staff audit log (PDPA, §9).
  opsOverview(): Promise<OpsOverview>;
  opsListOrganizers(): Promise<OpsOrganizer[]>;
  opsListEvents(): Promise<OpsEvent[]>;
  opsUsage(): Promise<OpsUsage>;
  /** Launch-gate numbers for one country (or all), for the pilot dashboard (Phase 5). */
  opsPilotMetrics(opts?: { country?: Country | 'all'; days?: number }): Promise<PilotMetrics>;
  /** Weekly growth funnel & attribution report by country (Prompt 9). */
  opsGrowthReport(opts?: {
    country?: Country | 'UG' | 'all';
    weeks?: number;
  }): Promise<GrowthReport>;
  opsLookup(query: string): Promise<OpsLookupResult>;
  opsRevealPhone(
    target: { kind: 'guest' | 'organizer'; id: string },
    reason: string,
  ): Promise<{ phoneE164: string }>;
  opsSetUserStatus(
    userId: string,
    status: 'active' | 'suspended',
    reason: string,
  ): Promise<OpsOrganizer>;
  opsSetEventPlan(eventId: string, plan: 'free' | 'paid'): Promise<OpsEvent>;
  opsListAudit(): Promise<OpsAuditEntry[]>;
  opsListDataRequests(): Promise<DataRequest[]>;
  opsResolveDataRequest(
    id: string,
    status: 'done' | 'rejected',
    note: string,
  ): Promise<DataRequest>;
  /** SMS and WhatsApp provider settings (ADR 031), admin staff only. Secrets come back masked. */
  opsMessagingSettings(): Promise<MessagingSettingsView>;
  /** A secret left empty keeps the saved one. Refused (`validation`) when required fields are missing. */
  opsSaveMessaging(
    route: MessagingRoute,
    input: MessagingSettingsInput,
  ): Promise<MessagingSettingsView>;
  /** Drops the saved settings for a route; the environment variables apply again. */
  opsResetMessaging(route: MessagingRoute): Promise<MessagingSettingsView>;
  opsTestMessaging(
    route: MessagingRoute,
    to: string,
  ): Promise<{ ok: boolean; provider: string; error: string | null }>;
  /** Admin staff: verifies the WhatsApp Cloud API token and Phone Number ID without sending a message. */
  opsTestWhatsAppCloudConnection(
    fields?: Record<string, string>,
  ): Promise<WhatsAppCloudConnectionResult>;
  /**
   * Moves SMS and WhatsApp credentials from the server's environment into saved settings (ADR 036).
   * Routes that already have saved settings are left alone; `imported` names the ones copied.
   */
  opsImportMessagingFromEnvironment(): Promise<
    MessagingSettingsView & { imported: MessagingRoute[] }
  >;
  /** Payment gateway settings (ADR 036), admin staff only. Secrets come back masked. */
  opsPaymentSettings(): Promise<PaymentSettingsView>;
  opsSavePayment(route: PaymentRoute, input: PaymentSettingsInput): Promise<PaymentSettingsView>;
  opsResetPayment(route: PaymentRoute): Promise<PaymentSettingsView>;
  /** Asks the gateway whether our key works, without moving money. */
  opsTestPayment(
    route: PaymentRoute,
  ): Promise<{ ok: boolean; provider: string | null; status: number | null; error: string | null }>;
  /** Sign-in codes: SMS or Firebase Phone Auth (ADR 049), admin staff only. The API key comes back masked. */
  opsSignInSettings(): Promise<SignInSettingsView>;
  opsSaveSignIn(input: SignInSettingsInput): Promise<SignInSettingsView>;
  opsResetSignIn(): Promise<SignInSettingsView>;
  /** Asks Firebase about the saved key: its project and authorized domains. Sends no SMS. */
  opsTestSignIn(): Promise<SignInTestResult>;
  /** Prices for cards and messages (ADR 042); every staff level may read, billing and admin change. */
  opsPricing(): Promise<PricingView>;
  opsSavePricing(catalog: PricingCatalog): Promise<PricingView>;
  opsListPurchases(status?: PurchaseStatus): Promise<OpsPurchase[]>;
  /** Money that came another way; needs a note (e.g. the bank reference). */
  opsMarkPurchasePaid(purchaseId: string, note: string): Promise<PurchaseView>;
  opsEventBilling(eventId: string): Promise<OpsEventBilling>;
  opsGrantCredit(eventId: string, input: Allowance & { note: string }): Promise<PurchaseView>;
  /** The business brand every visitor sees (public). */
  getBranding(): Promise<PublicBranding>;
  /** Branding for the staff form: adds who last saved it. Admin staff only. */
  opsBranding(): Promise<BrandingView>;
  opsSaveBranding(input: BrandingInput): Promise<BrandingView>;
  /** `data` is the SVG source, or base64 for PNG, JPEG and WebP. Refused (`validation`) if unsafe. */
  opsSetLogo(file: { mime: string; data: string }): Promise<BrandingView>;
  opsRemoveLogo(): Promise<BrandingView>;
  /** `data` is the SVG source, or base64 for PNG, JPEG and WebP. Refused (`validation`) if unsafe. */
  opsSetFavicon(file: { mime: string; data: string }): Promise<BrandingView>;
  opsRemoveFavicon(): Promise<BrandingView>;
  /** The Android APK on /programu (ADR 047): null until admin staff upload one. */
  opsAndroidRelease(): Promise<AndroidRelease | null>;
  opsUploadAndroidApp(file: Blob, version: string): Promise<AndroidRelease>;
  opsRemoveAndroidApp(): Promise<void>;
}
