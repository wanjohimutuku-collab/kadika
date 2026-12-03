import { and, desc, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm';
import {
  events,
  guests,
  invitations,
  messageLog,
  newId,
  retiredCardTokens,
  users,
} from '@harusi/db';
import { generateGuestToken, hashGuestToken } from '@harusi/crypto';
import { defaultEventTitle, formatMoney, hostNames, toZoned, type CardKind } from '@harusi/schemas';
import { pledgeSummaryOf } from './pledges';
import { composeSms, composeWhatsapp, dateText, senderOf } from './messages';
import type { Country } from '@harusi/schemas/country';
import { routeCountry, shortBaseFor, smsFor } from '../sms-routing';
import type {
  DeliveryState,
  MessageChannel,
  MessageTemplate,
  MessagingProvider,
} from '@harusi/messaging';
import { isNotOnWhatsapp } from '@harusi/messaging';
import type { Deps } from '../context';
import { ApiError } from '../errors';
import { decryptSecret, encryptSecret } from '../crypto-at-rest';
import type { EventService } from './events';
import { BillingService, type CreditBudget } from './billing';
import { BrandingService } from './branding';
import { recordAudit } from './audit';
import { MemoriesService } from './memories';
import { CARD_DELIVERY_KINDS } from '@harusi/schemas/billing';

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [500, 2_000];
/** A `queued` claim older than this belongs to a send that died; the guest counts as unsent again. */
const CLAIM_STALE_MS = 15 * 60_000;

/**
 * Who a send goes to. `remaining` and `failed` fit invitations; `unanswered` (invited, no reply yet),
 * `confirmed` (guests who confirmed attendance), and `all` (everyone invited who has not declined)
 * fit reminders; ids and a group fit both (ADR 030).
 */
export type SendTarget =
  | 'remaining'
  | 'failed'
  | 'unanswered'
  | 'confirmed'
  | 'all'
  | { guestIds: string[] }
  | { group: string };
export type SendKind = 'invite' | 'reminder';
export interface SendInput {
  target: SendTarget;
  /**
   * `auto` follows each guest's channel preference (WhatsApp, with SMS as backup). `whatsapp` and `sms`
   * send on that channel only: a guest the organiser sends WhatsApp never gets a paid SMS (ADR 064).
   */
  channel?: 'auto' | 'whatsapp' | 'sms';
  /** `auto` only: when true (default), send an SMS if WhatsApp fails or is not delivered in time. */
  whatsappFallbackToSms?: boolean;
  /** `invite` (the default) is the first message; `reminder` nudges guests already invited. */
  kind?: SendKind;
  /**
   * Which cards to send: `invitation` (RSVP and QR) or `contribution` (asks for a contribution only).
   * Left out, both kinds match, as before (ADR 041).
   */
  cardKind?: CardKind;
}

/** A guest who was reminded in this window is not reminded again, so a double tap or a re-run is safe. */
export const REMINDER_COOLDOWN_MS = 12 * 3_600_000;
const REMINDER_KINDS = ['reminder', 'reminder_14', 'reminder_7', 'reminder_1'];
const OPEN_INVITATION = ['sent', 'delivered', 'opened'] as const;

/** Rejects an audience that makes no sense for the kind, e.g. "unanswered" for a first invitation. */
export function assertTargetFits(kind: SendKind, t: SendTarget): void {
  if (typeof t !== 'string') return;
  const fits =
    kind === 'invite'
      ? t === 'remaining' || t === 'failed'
      : t === 'unanswered' || t === 'confirmed' || t === 'all';
  if (!fits) throw new ApiError('validation', `The audience "${t}" does not fit a ${kind}`);
}

/** A contribution card is a first message; its follow-ups are pledge reminders, which know who still owes. */
export function assertCardKindFits(kind: SendKind, cardKind?: CardKind): void {
  if (kind === 'reminder' && cardKind === 'contribution')
    throw new ApiError(
      'validation',
      'Contribution cards are followed up with pledge reminders, not invitation reminders',
      { field: 'cardKind' },
    );
}

/** A contribution card asks for money; with contributions switched off it would only say "closed". */
export function assertContributionsOpen(
  event: Pick<typeof events.$inferSelect, 'pledgesEnabled'>,
  cardKind?: CardKind,
): void {
  if (cardKind === 'contribution' && !event.pledgesEnabled)
    throw new ApiError('conflict', 'Contributions are switched off for this event', {
      reason: 'contributions_off',
    });
}
export interface SendSummary {
  total: number;
  sent: number;
  failed: number;
  /** Print-only guests and guests without a phone number: nothing to send. */
  skipped: number;
  byChannel: { whatsapp: number; sms: number };
  failures: { guestId: string; error: string }[];
}

export { dateText } from './messages';

/** How the message status page groups messages (ADR 064). */
export type MessageBucket = 'sent' | 'delivered' | 'failed';
export const MESSAGE_BUCKETS = ['sent', 'delivered', 'failed'] as const;
/** Numbers looked up for WhatsApp in one go; a bigger list is checked over several requests. */
const WHATSAPP_CHECK_MAX = 2_000;

function bucketOf(status: string): MessageBucket {
  if (status === 'failed') return 'failed';
  return status === 'delivered' || status === 'read' ? 'delivered' : 'sent';
}

/** The kind of a logged message as the console resends it; reminders of every schedule are one. */
function followUpKind(
  kind: string,
): 'invite' | 'reminder' | 'pledge_reminder' | 'memories' | 'other' {
  if (kind === 'invite' || kind === 'fallback') return 'invite';
  if (kind === 'reminder' || kind.startsWith('reminder_')) return 'reminder';
  if (kind === 'pledge_reminder' || kind === 'memories') return kind;
  return 'other';
}

/** A provider error as the console shows it: short, and with anything that looks like a phone number hidden. */
function safeError(error: string): string {
  return error.replace(/\+?\d[\d\s-]{6,}\d/g, '…').slice(0, 160);
}

/**
 * Invitation delivery (§7.2, ADR 017). Queue-agnostic: each guest is one unit of work, so a BullMQ
 * worker can run the same `deliverOne` later. Every attempt is written to `message_log`.
 */
export class DeliveryService {
  constructor(
    private deps: Deps,
    private eventsSvc: EventService,
  ) {}

  private billingSvc?: BillingService;
  private get billing(): BillingService {
    return (this.billingSvc ??= new BillingService(this.deps, this.eventsSvc));
  }

  private async assertCanSend(eventId: string, userId: string) {
    const role = await this.eventsSvc.role(eventId, userId);
    if (role === 'gate') throw new ApiError('forbidden', 'Gate agents cannot send invitations');
  }

  /** The card token for a guest; rotates it once for rows created before ADR 017. */
  private async cardToken(inv: typeof invitations.$inferSelect): Promise<string> {
    const secret = this.deps.config.keyEncSecret;
    if (inv.tokenEnc) return decryptSecret(inv.tokenEnc, secret);
    const token = generateGuestToken(this.deps.random);
    await this.deps.db.transaction(async (tx) => {
      await tx
        .insert(retiredCardTokens)
        .values({ id: newId(), guestId: inv.guestId, tokenHash: inv.tokenHash })
        .onConflictDoNothing();
      await tx
        .update(invitations)
        .set({ tokenHash: hashGuestToken(token), tokenEnc: await encryptSecret(token, secret) })
        .where(eq(invitations.id, inv.id));
    });
    return token;
  }

  /** WhatsApp is one route; SMS goes through the route of the number's own country (ADR 026). */
  private provider(
    channel: MessageChannel,
    to: string,
    eventCountry: Country,
  ): MessagingProvider | undefined {
    return channel === 'whatsapp'
      ? this.deps.whatsapp
      : smsFor(this.deps, routeCountry(to, eventCountry));
  }

  private async attempt(
    p: MessagingProvider,
    to: string,
    body: string,
    template?: MessageTemplate,
  ): Promise<{ ok: true; id: string; cost?: number } | { ok: false; error: string }> {
    const sleep = this.deps.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
    let error = 'unknown error';
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      try {
        const r = await p.send(to, body, template);
        return { ok: true, id: r.providerMsgId, cost: r.cost };
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
        // A number without WhatsApp stays without it: trying again only wastes time.
        if (isNotOnWhatsapp(error)) break;
        if (i < MAX_ATTEMPTS - 1) await sleep(BACKOFF_MS[i] ?? 2_000);
      }
    }
    return { ok: false, error };
  }

  private async log(
    guestId: string,
    channel: MessageChannel,
    provider: string,
    r: Awaited<ReturnType<DeliveryService['attempt']>>,
    kind: string,
  ) {
    await this.deps.db.insert(messageLog).values({
      id: newId(),
      guestId,
      channel,
      kind,
      provider,
      providerMsgId: r.ok ? r.id : null,
      status: r.ok ? 'sent' : 'failed',
      error: r.ok ? null : r.error,
      cost: r.ok ? (r.cost ?? null) : null,
    });
  }

  /**
   * Channels to try for a guest, in order. A channel the organiser picked is the only one used, so a
   * WhatsApp send never turns into paid SMS (ADR 064); a number known to have no WhatsApp gets none.
   * `auto` tries WhatsApp first for smartphone guests, with SMS as backup when `fallback` (§7.2).
   */
  private channelsFor(
    g: typeof guests.$inferSelect,
    wanted: NonNullable<SendInput['channel']>,
    fallback = true,
  ): MessageChannel[] {
    if (!g.phoneE164 || g.inviteChannelPref === 'print') return [];
    if (wanted === 'sms') return ['sms'];
    if (wanted === 'whatsapp')
      return this.deps.whatsapp && g.whatsappStatus !== 'no' ? ['whatsapp'] : [];
    const wa =
      g.hasSmartphone !== false && g.inviteChannelPref !== 'sms' && g.whatsappStatus !== 'no';
    return wa && this.deps.whatsapp ? (fallback ? ['whatsapp', 'sms'] : ['whatsapp']) : ['sms'];
  }

  /**
   * Channels for a follow-up (automatic reminders, pledge reminders): the channel the card went on.
   * SMS backs WhatsApp up only when the organiser's send allowed it (ADR 064).
   */
  private followUpChannels(
    g: typeof guests.$inferSelect,
    inv: typeof invitations.$inferSelect,
  ): MessageChannel[] {
    if (inv.channelLast !== 'whatsapp') return ['sms'];
    const wa = this.deps.whatsapp && g.whatsappStatus !== 'no';
    if (!inv.smsFallback) return wa ? ['whatsapp'] : [];
    return wa ? ['whatsapp', 'sms'] : ['sms'];
  }

  /** Remembers whether a guest's number has WhatsApp, learnt from a lookup, a report or a failure. */
  private async setWhatsappStatus(guestIds: string[], status: 'yes' | 'no') {
    if (guestIds.length === 0) return;
    await this.deps.db
      .update(guests)
      .set({ whatsappStatus: status, whatsappCheckedAt: this.deps.now() })
      .where(inArray(guests.id, guestIds));
  }

  /** Builds the text for one guest (invitation or reminder) with a fresh card link. */
  private async text(
    guest: typeof guests.$inferSelect,
    inv: typeof invitations.$inferSelect,
    event: typeof events.$inferSelect,
    daysLeft?: number,
  ): Promise<{ text: string; template: MessageTemplate }> {
    const [a = '', b = ''] = event.coupleNames.split('&').map((x) => x.trim());
    const cardToken = await this.cardToken(inv);
    const link = `${shortBaseFor(this.deps.config, event.country)}/s/${cardToken}`;
    const hosts = hostNames(a, b);
    // One template set for every occasion and country: {{1}} names the event in the guest's language,
    // e.g. "Harusi ya Neema & Baraka" or "Ubarikio wa Asha" (ADR 063).
    const title = defaultEventTitle(event.eventKind, hosts, guest.language);
    // Lets a template approved before ADR 063 (hosts in place of the event) still go out.
    const hostParts = { a, b, joined: hosts };
    const input = { event, guest, link, daysLeft };
    const siteBase = shortBaseFor(this.deps.config, event.country);
    const mediaUrl = `${siteBase}/api/card-image?token=${encodeURIComponent(cardToken)}&code=${encodeURIComponent(guest.shortCode)}&locale=${encodeURIComponent(guest.language)}`;
    // A contribution card asks for a contribution only; an invitation card invites (ADR 029).
    if (guest.cardKind === 'contribution') {
      const sender = senderOf(event, guest.language).name;
      return {
        text: composeSms('contribution', input),
        template: {
          kind: 'contribution',
          locale: guest.language,
          country: event.country,
          params: [title, sender, link],
          hosts: hostParts,
          mediaUrl,
        },
      };
    }
    const when =
      daysLeft === undefined
        ? dateText(event.dateStart, guest.language, event.timezone)
        : String(daysLeft);
    const template: MessageTemplate = {
      kind: daysLeft === undefined ? 'invite' : 'reminder',
      locale: guest.language,
      country: event.country,
      params: [title, when, link, guest.shortCode],
      hosts: hostParts,
      mediaUrl,
    };
    return { text: composeSms(daysLeft === undefined ? 'invite' : 'reminder', input), template };
  }

  /** Tries each channel in order; logs every attempt; marks the invitation sent on the first success. */
  private async dispatch(
    guest: typeof guests.$inferSelect,
    inv: typeof invitations.$inferSelect,
    event: typeof events.$inferSelect,
    kind: string,
    channels: MessageChannel[],
    daysLeft?: number,
    built?: { text: string; template: MessageTemplate },
    budget?: CreditBudget,
  ): Promise<{ ok: true; channel: MessageChannel } | { ok: false; error: string }> {
    // Rollback lever: nothing new goes out for Kenya; the invitation stays `created` for a later resend.
    if (event.country !== 'TZ' && this.deps.config.kenyaSendingPaused)
      return { ok: false, error: 'sending paused' };
    const { text, template } = built ?? (await this.text(guest, inv, event, daysLeft));
    const credit = budget ?? (await this.billing.budget(event.id));
    // ADR 042: sending a guest's card the first time generates it (one card); everything else that is
    // not the card itself (reminders, pledge reminders) spends one reminder credit per message.
    const delivers = (CARD_DELIVERY_KINDS as readonly string[]).includes(kind);
    const generates = delivers && !guest.cardGeneratedAt;
    if (generates && !credit.takeCard()) return { ok: false, error: 'quota_exceeded' };
    let lastError = 'no provider configured';
    for (const ch of channels) {
      const p = this.provider(ch, guest.phoneE164!, event.country);
      if (!p) continue;
      if (!delivers && !credit.takeMessage()) {
        lastError = 'quota_exceeded';
        break;
      }
      // Organiser's custom WhatsApp template wins when set; otherwise built text
      const cardMessages = (event.cardContent as { messages?: Record<string, string> } | null)
        ?.messages;
      const ownWa =
        cardMessages &&
        cardMessages[
          guest.cardKind === 'contribution'
            ? 'contributionWhatsapp'
            : daysLeft === undefined
              ? 'inviteWhatsapp'
              : 'reminderWhatsapp'
        ];
      const msgBody =
        ch === 'whatsapp' && ownWa
          ? composeWhatsapp(
              guest.cardKind === 'contribution'
                ? 'contribution'
                : daysLeft === undefined
                  ? 'invite'
                  : 'reminder',
              {
                event,
                guest,
                link: `${shortBaseFor(this.deps.config, event.country)}/s/${await this.cardToken(inv)}`,
                daysLeft,
              },
            )
          : text;
      const r = await this.attempt(p, guest.phoneE164!, msgBody, template);
      await this.log(guest.id, ch, p.name, r, kind);
      if (!r.ok && ch === 'whatsapp' && isNotOnWhatsapp(r.error))
        await this.setWhatsappStatus([guest.id], 'no');
      if (!r.ok && ch === 'whatsapp' && this.deps.config.logRequests) {
        console.warn(
          JSON.stringify({
            level: 'warn',
            msg: 'whatsapp delivery failed',
            eventId: event.id,
            guestId: guest.id,
            kind,
            provider: p.name,
            error: r.error,
          }),
        );
      }
      if (!r.ok && !delivers) credit.refundMessage(); // a failed message is not charged
      if (r.ok) {
        if (generates) await this.billing.markGenerated([guest.id]);
        await this.deps.db
          .update(invitations)
          .set({
            ...(kind === 'invite' ? { status: 'sent' as const, sentAt: this.deps.now() } : {}),
            channelLast: ch,
            // Only a send that offered SMS behind WhatsApp lets the later fallbacks send one.
            smsFallback: channels.length > 1,
          })
          .where(
            kind === 'invite'
              ? and(eq(invitations.id, inv.id), inArray(invitations.status, ['created', 'queued']))
              : eq(invitations.id, inv.id),
          );
        return { ok: true, channel: ch };
      }
      lastError = r.error;
    }
    if (generates) credit.refundCard(); // nothing reached the guest: the card is not charged
    return { ok: false, error: lastError };
  }

  /**
   * Delivery webhook (WhatsApp `messages.update`, SMS reports). Moves the message and, for a
   * delivered/read message, the invitation forward — never backwards (§5, P8).
   * When Meta reports an async `failed` webhook for an invite sent on WhatsApp, immediately fall
   * back to SMS (once) so the guest still receives their card without waiting for the 6h tick.
   */
  async recordDelivery(
    providerMsgId: string,
    state: DeliveryState,
    extra: { network?: string; failureReason?: string } = {},
  ): Promise<boolean> {
    const [m] = await this.deps.db
      .select()
      .from(messageLog)
      .where(eq(messageLog.providerMsgId, providerMsgId));
    if (!m) return false;
    if (state === 'pending') return true;
    const status = state === 'failed' ? 'failed' : state;
    if (m.status !== 'read') {
      await this.deps.db
        .update(messageLog)
        .set({
          status,
          ...(extra.network ? { network: extra.network } : {}),
          ...(state === 'failed' && extra.failureReason ? { error: extra.failureReason } : {}),
        })
        .where(eq(messageLog.id, m.id));
    }
    if (m.channel === 'whatsapp' && (state === 'delivered' || state === 'read'))
      await this.setWhatsappStatus([m.guestId], 'yes');
    if (m.channel === 'whatsapp' && state === 'failed' && isNotOnWhatsapp(extra.failureReason))
      await this.setWhatsappStatus([m.guestId], 'no');
    if (state === 'delivered' || state === 'read') {
      await this.deps.db
        .update(invitations)
        .set({ status: 'delivered', deliveredAt: this.deps.now() })
        .where(
          and(
            eq(invitations.guestId, m.guestId),
            inArray(invitations.status, ['created', 'queued', 'sent']),
          ),
        );
    } else if (state === 'failed' && m.channel === 'whatsapp' && m.kind === 'invite') {
      const [row] = await this.deps.db
        .select({ guest: guests, inv: invitations, event: events })
        .from(invitations)
        .innerJoin(guests, eq(guests.id, invitations.guestId))
        .innerJoin(events, eq(events.id, guests.eventId))
        .where(
          and(
            eq(invitations.guestId, m.guestId),
            eq(invitations.status, 'sent'),
            eq(invitations.channelLast, 'whatsapp'),
            // The organiser picked WhatsApp only: no SMS behind it (ADR 064).
            eq(invitations.smsFallback, true),
            isNull(guests.deletedAt),
          ),
        );
      if (row?.guest.phoneE164) {
        const [alreadyFallback] = await this.deps.db
          .select({ id: messageLog.id })
          .from(messageLog)
          .where(and(eq(messageLog.guestId, m.guestId), eq(messageLog.kind, 'fallback')));
        if (!alreadyFallback) {
          const fb = await this.dispatch(row.guest, row.inv, row.event, 'fallback', ['sms']);
          if (!fb.ok) {
            await this.deps.db
              .update(invitations)
              .set({ status: 'created', sentAt: null })
              .where(and(eq(invitations.id, row.inv.id), eq(invitations.status, 'sent')));
          }
        }
      }
    }
    return true;
  }

  /**
   * WhatsApp invitations still not delivered after `hours` get one SMS (§7.2). Safe to run on a
   * schedule: a guest gets at most one `fallback` message.
   */
  async fallbackUndelivered(hours: number): Promise<{ sent: number; failed: number }> {
    const cutoff = new Date(this.deps.now().getTime() - hours * 3_600_000);
    const rows = await this.deps.db
      .select({ guest: guests, inv: invitations, event: events })
      .from(invitations)
      .innerJoin(guests, eq(guests.id, invitations.guestId))
      .innerJoin(events, eq(events.id, guests.eventId))
      .where(
        and(
          eq(invitations.status, 'sent'),
          eq(invitations.channelLast, 'whatsapp'),
          eq(invitations.smsFallback, true),
          lt(invitations.sentAt, cutoff),
          isNull(guests.deletedAt),
        ),
      );
    const done = new Set(
      (
        await this.deps.db
          .select({ guestId: messageLog.guestId })
          .from(messageLog)
          .where(eq(messageLog.kind, 'fallback'))
      ).map((r) => r.guestId),
    );
    const out = { sent: 0, failed: 0 };
    for (const { guest, inv, event } of rows) {
      if (!guest.phoneE164 || done.has(guest.id)) continue;
      const r = await this.dispatch(guest, inv, event, 'fallback', ['sms']);
      out[r.ok ? 'sent' : 'failed']++;
    }
    return out;
  }

  /**
   * Reminders at T-14, T-7 and T-1 days (§7.4) to guests who have been invited but not answered.
   * Respects opt-out; each guest gets each reminder once, even if the job runs many times a day.
   */
  async sendReminders(): Promise<{ sent: number; failed: number }> {
    const now = this.deps.now();
    const dayOf = (d: Date, tz: string) => Math.floor(toZoned(d, tz).getTime() / 86_400_000);
    // SMS-reminder-only accounts (ADR 055) have no cards to remind about; they send their own texts.
    const evs = await this.deps.db
      .select()
      .from(events)
      .where(and(eq(events.status, 'active'), eq(events.product, 'cards')));
    const out = { sent: 0, failed: 0 };
    for (const event of evs) {
      // Only between 08:00 and 20:00 in the event's own time zone: nobody wants a reminder at night.
      const localHour = toZoned(now, event.timezone).getUTCHours();
      if (localHour < 8 || localHour >= 20) continue;
      const daysLeft = dayOf(event.dateStart, event.timezone) - dayOf(now, event.timezone);
      if (![14, 7, 1].includes(daysLeft)) continue;
      const kind = `reminder_${daysLeft}`;
      const rows = await this.deps.db
        .select({ guest: guests, inv: invitations })
        .from(guests)
        .innerJoin(invitations, eq(invitations.guestId, guests.id))
        .where(
          and(
            eq(guests.eventId, event.id),
            isNull(guests.deletedAt),
            eq(guests.remindersOptOut, false),
            eq(guests.cardKind, 'invitation'),
            inArray(invitations.status, ['sent', 'delivered', 'opened']),
          ),
        );
      const already = new Set(
        (
          await this.deps.db
            .select({ guestId: messageLog.guestId })
            .from(messageLog)
            .innerJoin(guests, eq(guests.id, messageLog.guestId))
            .where(and(eq(guests.eventId, event.id), eq(messageLog.kind, kind)))
        ).map((r) => r.guestId),
      );
      for (const { guest, inv } of rows) {
        if (!guest.phoneE164 || guest.inviteChannelPref === 'print' || already.has(guest.id))
          continue;
        const channels = this.followUpChannels(guest, inv);
        if (channels.length === 0) continue;
        const r = await this.dispatch(guest, inv, event, kind, channels, daysLeft);
        out[r.ok ? 'sent' : 'failed']++;
      }
    }
    return out;
  }

  /** Polls the SMS gateway for reports on messages sent in the last 48 hours. */
  async pollSmsReports(limit = 200): Promise<number> {
    const report = this.deps.smsReport;
    if (!report) return 0;
    const since = new Date(this.deps.now().getTime() - 48 * 3_600_000);
    const rows = await this.deps.db
      .select({ id: messageLog.providerMsgId })
      .from(messageLog)
      .where(
        and(
          eq(messageLog.channel, 'sms'),
          eq(messageLog.status, 'sent'),
          gt(messageLog.createdAt, since),
        ),
      )
      .limit(limit);
    let n = 0;
    for (const r of rows) {
      if (!r.id) continue;
      try {
        const state = await report(r.id);
        if (state !== 'pending' && (await this.recordDelivery(r.id, state))) n++;
      } catch {
        // a failing report lookup is retried on the next tick
      }
    }
    return n;
  }

  /** The guest stops reminders from the card page; the invitation itself stays valid. */
  async optOutReminders(cardTokenHash: string): Promise<boolean> {
    const [inv] = await this.deps.db
      .select({ guestId: invitations.guestId })
      .from(invitations)
      .where(eq(invitations.tokenHash, cardTokenHash));
    if (!inv) return false;
    await this.deps.db
      .update(guests)
      .set({ remindersOptOut: true })
      .where(eq(guests.id, inv.guestId));
    return true;
  }

  /**
   * "Your balance is TZS …" to guests who still owe a pledge, with their card link to pay (§7.5).
   * Committee and owner only. A guest who opted out of reminders, has no phone, owes nothing, or
   * was already reminded in the last three days is skipped, so nobody is nagged.
   */
  async sendPledgeReminders(eventId: string, userId: string, guestIds: string[]) {
    const role = await this.eventsSvc.role(eventId, userId);
    if (role === 'gate') throw new ApiError('forbidden', 'Gate agents cannot send reminders');
    const [event] = await this.deps.db.select().from(events).where(eq(events.id, eventId));
    if (!event) throw new ApiError('not_found', 'Event not found');
    const rows = await this.deps.db
      .select({ guest: guests, inv: invitations })
      .from(guests)
      .innerJoin(invitations, eq(invitations.guestId, guests.id))
      .where(
        and(eq(guests.eventId, eventId), isNull(guests.deletedAt), inArray(guests.id, guestIds)),
      );
    const since = new Date(this.deps.now().getTime() - 72 * 3_600_000);
    const recent = new Set(
      (
        await this.deps.db
          .select({ guestId: messageLog.guestId })
          .from(messageLog)
          .where(and(eq(messageLog.kind, 'pledge_reminder'), gt(messageLog.createdAt, since)))
      ).map((r) => r.guestId),
    );
    const [a = '', b = ''] = event.coupleNames.split('&').map((x) => x.trim());
    const hosts = hostNames(a, b);
    const out = { sent: 0, failed: 0, skipped: 0 };
    for (const { guest, inv } of rows) {
      const s = await pledgeSummaryOf(this.deps, guest.id);
      if (
        !guest.phoneE164 ||
        // The reminder links to the guest's card, and only a contribution card shows the balance.
        guest.cardKind !== 'contribution' ||
        guest.remindersOptOut ||
        recent.has(guest.id) ||
        !s ||
        s.balance <= 0
      ) {
        out.skipped++;
        continue;
      }
      const money = (n: number) => formatMoney(n, event.currency);
      const link = `${shortBaseFor(this.deps.config, event.country)}/s/${await this.cardToken(inv)}`;
      const text = composeSms('pledge', {
        event,
        guest,
        link,
        pledge: { amount: s.amount, balance: s.balance },
      });
      const channels = this.followUpChannels(guest, inv);
      if (channels.length === 0) {
        out.skipped++;
        continue;
      }
      const r = await this.dispatch(guest, inv, event, 'pledge_reminder', channels, undefined, {
        text,
        template: {
          kind: 'pledge',
          locale: guest.language,
          country: event.country,
          params: [guest.displayName, hosts, money(s.amount), money(s.balance), link],
        },
      });
      out[r.ok ? 'sent' : 'failed']++;
    }
    return out;
  }

  /**
   * Kumbukumbu (ADR 050): each guest with a phone gets their own memories link. Spends one reminder
   * credit per message that is not a failure (ADR 042), refused up front when credits are short.
   */
  async sendMemories(eventId: string, userId: string, guestIds: string[] | 'all') {
    const role = await this.eventsSvc.role(eventId, userId);
    if (role === 'gate') throw new ApiError('forbidden', 'Gate agents cannot send messages');
    const memoriesSvc = new MemoriesService(this.deps, this.eventsSvc);
    if (!(await memoriesSvc.unlocked(eventId)))
      throw new ApiError('payment_required', 'Buy cards to unlock memories', {
        reason: 'feature_locked',
        feature: 'memories',
      });
    if (!(await memoriesSvc.availableFor(eventId)))
      throw new ApiError('validation', 'Add photos and switch the page on first', {
        reason: 'no_memories',
      });
    const [event] = await this.deps.db.select().from(events).where(eq(events.id, eventId));
    if (!event) throw new ApiError('not_found', 'Event not found');
    const rows = await this.deps.db
      .select({ guest: guests, inv: invitations })
      .from(guests)
      .innerJoin(invitations, eq(invitations.guestId, guests.id))
      .where(
        and(
          eq(guests.eventId, eventId),
          isNull(guests.deletedAt),
          isNotNull(guests.phoneE164),
          ...(guestIds === 'all' ? [] : [inArray(guests.id, guestIds)]),
        ),
      );
    const targets = rows.filter((r) => this.channelsFor(r.guest, 'auto').length > 0);
    await this.billing.assertCanUse(eventId, { messages: targets.length });
    const budget = await this.billing.budget(eventId);
    const [a = '', b = ''] = event.coupleNames.split('&').map((x) => x.trim());
    const hosts = hostNames(a, b);
    const out = { sent: 0, failed: 0, skipped: rows.length - targets.length };
    for (const { guest, inv } of targets) {
      const link = `${shortBaseFor(this.deps.config, event.country)}/s/${await this.cardToken(inv)}/k`;
      const r = await this.dispatch(
        guest,
        inv,
        event,
        'memories',
        this.channelsFor(guest, 'auto'),
        undefined,
        {
          text: composeSms('memories', { event, guest, link }),
          template: {
            kind: 'memories',
            locale: guest.language,
            country: event.country,
            params: [hosts, link],
          },
        },
        budget,
      );
      out[r.ok ? 'sent' : 'failed']++;
    }
    return out;
  }

  /** The guest's own memories link, and a wa.me link the host opens on their own phone (free). */
  async memoriesLink(guestId: string, userId: string) {
    const [row] = await this.deps.db
      .select({ guest: guests, inv: invitations, event: events })
      .from(guests)
      .innerJoin(events, eq(events.id, guests.eventId))
      .leftJoin(invitations, eq(invitations.guestId, guests.id))
      .where(and(eq(guests.id, guestId), isNull(guests.deletedAt)));
    if (!row) throw new ApiError('not_found', 'Guest not found');
    const role = await this.eventsSvc.role(row.event.id, userId);
    if (role === 'gate') throw new ApiError('forbidden', 'Gate agents cannot share links');
    if (!row.inv)
      throw new ApiError('conflict', 'This guest has no card yet', { reason: 'no_invitation' });
    // The country's short domain, as in the SMS; `/s/<token>/k` opens `/c/<token>/kumbukumbu`.
    const url = `${shortBaseFor(this.deps.config, row.event.country)}/s/${await this.cardToken(row.inv)}/k`;
    const text = composeSms('memories', { event: row.event, guest: row.guest, link: url });
    const waUrl = row.guest.phoneE164
      ? `https://wa.me/${row.guest.phoneE164.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
      : null;
    return { url, waUrl };
  }

  async send(eventId: string, userId: string, input: SendInput): Promise<SendSummary> {
    await this.assertCanSend(eventId, userId);
    await this.eventsSvc.assertCardsProduct(eventId);
    // Picking WhatsApp means WhatsApp only, so with no WhatsApp line there is nothing to send on.
    if (input.channel === 'whatsapp' && !this.deps.whatsapp)
      throw new ApiError('validation', 'WhatsApp is not available', {
        field: 'channel',
        reason: 'whatsapp_unavailable',
      });
    // Refuse up front (402) when the event cannot generate every card, or pay for every reminder, that
    // this send would need (ADR 042).
    await this.billing.assertCanUse(eventId, await this.needs(eventId, input));
    return this.run(eventId, input);
  }

  /** Cards a send would generate and reminder credits it would spend, by the same rules as `run`. */
  private async needs(eventId: string, input: SendInput) {
    const { kind, picked } = await this.pick(eventId, input);
    const reminded =
      kind === 'reminder'
        ? await this.recentlyReminded(
            picked.map((p) => p.guest.id),
            this.deps.now(),
          )
        : new Set<string>();
    let cards = 0;
    let messages = 0;
    const fallback = input.whatsappFallbackToSms ?? true;
    for (const { guest } of picked) {
      if (this.channelsFor(guest, input.channel ?? 'auto', fallback).length === 0) continue;
      if (kind === 'reminder') {
        if (!guest.remindersOptOut && !reminded.has(guest.id)) messages++;
      } else if (!guest.cardGeneratedAt) cards++;
    }
    return { cards, messages };
  }

  /** The guests an audience matches, with the event; nothing is sent. */
  private async pick(eventId: string, input: SendInput) {
    const kind = input.kind ?? 'invite';
    assertTargetFits(kind, input.target);
    assertCardKindFits(kind, input.cardKind);
    const [event] = await this.deps.db.select().from(events).where(eq(events.id, eventId));
    if (!event) throw new ApiError('not_found', 'Event not found');

    const rows = await this.deps.db
      .select({ guest: guests, inv: invitations })
      .from(guests)
      .innerJoin(invitations, eq(invitations.guestId, guests.id))
      .where(
        and(
          eq(guests.eventId, eventId),
          isNull(guests.deletedAt),
          input.cardKind ? eq(guests.cardKind, input.cardKind) : undefined,
        ),
      );

    const t = input.target;
    if (kind === 'reminder') {
      // A reminder goes to an invitation card that was sent; contribution cards have pledge reminders.
      const open = (s: string) => (OPEN_INVITATION as readonly string[]).includes(s);
      const picked = rows.filter(({ guest, inv }) => {
        if (guest.cardKind !== 'invitation') return false;
        if (t === 'unanswered') return open(inv.status);
        if (t === 'confirmed') return inv.status === 'confirmed';
        if (t === 'all') return open(inv.status) || inv.status === 'confirmed';
        if (typeof t === 'string') return false;
        if ('guestIds' in t) return t.guestIds.includes(guest.id);
        return guest.groupLabel === t.group && open(inv.status);
      });
      return { event, kind, picked };
    }

    const failedIds =
      t === 'failed'
        ? new Set(
            (
              await this.deps.db
                .select({ guestId: messageLog.guestId })
                .from(messageLog)
                .where(eq(messageLog.status, 'failed'))
            ).map((r) => r.guestId),
          )
        : null;
    const unsent = (inv: typeof invitations.$inferSelect) => this.unsent(inv);
    const picked = rows.filter(({ guest, inv }) => {
      if (t === 'remaining') return unsent(inv);
      if (t === 'failed') return unsent(inv) && failedIds!.has(guest.id);
      if (typeof t === 'string') return false;
      if ('guestIds' in t) return t.guestIds.includes(guest.id);
      return guest.groupLabel === t.group && unsent(inv);
    });
    return { event, kind, picked };
  }

  /** Not sent yet: `created`, or `queued` by a send that died before finishing (claim gone stale). */
  private unsent(inv: typeof invitations.$inferSelect): boolean {
    if (inv.status === 'created') return true;
    return (
      inv.status === 'queued' &&
      inv.updatedAt.getTime() < this.deps.now().getTime() - CLAIM_STALE_MS
    );
  }

  /**
   * Claims an unsent invitation for this run (`created` → `queued`) with a conditional update, so two
   * sends running at once (a retried request, a scheduled send next to a manual one, two committee
   * members) never text the same guest twice. False: another run has it.
   */
  private async claim(inv: typeof invitations.$inferSelect): Promise<boolean> {
    const now = this.deps.now();
    const [row] = await this.deps.db
      .update(invitations)
      .set({ status: 'queued', updatedAt: now })
      .where(
        and(
          eq(invitations.id, inv.id),
          or(
            eq(invitations.status, 'created'),
            and(
              eq(invitations.status, 'queued'),
              lt(invitations.updatedAt, new Date(now.getTime() - CLAIM_STALE_MS)),
            ),
          ),
        ),
      )
      .returning({ id: invitations.id });
    return !!row;
  }

  /** Gives a claimed invitation back when nothing reached the guest, so a later send retries it. */
  private async unclaim(inv: typeof invitations.$inferSelect): Promise<void> {
    await this.deps.db
      .update(invitations)
      .set({ status: 'created' })
      .where(and(eq(invitations.id, inv.id), eq(invitations.status, 'queued')));
  }

  /** How many guests an audience matches right now (a scheduled send stores this as its estimate). */
  async countAudience(eventId: string, input: SendInput): Promise<number> {
    return (await this.pick(eventId, input)).picked.length;
  }

  /** Guests reminded inside the cooldown window; a reminder skips them, so a double tap texts nobody twice. */
  private async recentlyReminded(guestIds: string[], now: Date): Promise<Set<string>> {
    if (guestIds.length === 0) return new Set();
    const rows = await this.deps.db
      .select({ guestId: messageLog.guestId })
      .from(messageLog)
      .where(
        and(
          inArray(messageLog.guestId, guestIds),
          inArray(messageLog.kind, REMINDER_KINDS),
          eq(messageLog.status, 'sent'),
          gt(messageLog.createdAt, new Date(now.getTime() - REMINDER_COOLDOWN_MS)),
        ),
      );
    return new Set(rows.map((r) => r.guestId));
  }

  /**
   * What a send would do right now, with nothing sent: who it reaches and how. It uses the same audience
   * and skip rules as `run`, so the numbers match what the send then does (ADR 041).
   */
  async preview(eventId: string, userId: string, input: SendInput) {
    await this.assertCanSend(eventId, userId);
    const { kind, picked } = await this.pick(eventId, input);
    const reminded =
      kind === 'reminder'
        ? await this.recentlyReminded(
            picked.map((p) => p.guest.id),
            this.deps.now(),
          )
        : new Set<string>();
    const byChannel = { whatsapp: 0, sms: 0, print: 0 };
    let total = 0;
    let withoutPhone = 0;
    let notOnWhatsapp = 0;
    let whatsappUnchecked = 0;
    const fallback = input.whatsappFallbackToSms ?? true;
    for (const { guest } of picked) {
      // A guest who stopped reminders, or was just reminded, is not part of a reminder.
      if (kind === 'reminder' && (guest.remindersOptOut || reminded.has(guest.id))) continue;
      total++;
      if (!guest.phoneE164) withoutPhone++;
      else if (guest.inviteChannelPref !== 'print' && !guest.whatsappStatus) whatsappUnchecked++;
      const channels = this.channelsFor(guest, input.channel ?? 'auto', fallback);
      if (channels.length > 0) byChannel[channels[0] === 'whatsapp' ? 'whatsapp' : 'sms']++;
      // Nothing to send electronically: a printed card, or no phone number.
      else if (!guest.phoneE164 || guest.inviteChannelPref === 'print') byChannel.print++;
      // WhatsApp picked, but this number has no WhatsApp (or there is no WhatsApp line): skipped.
      else notOnWhatsapp++;
    }
    return {
      total,
      byChannel,
      withoutPhone,
      /** Skipped by a WhatsApp-only send: no WhatsApp on the number, or no WhatsApp line (ADR 064). */
      notOnWhatsapp,
      /** Guests with a phone whose WhatsApp nobody has checked yet. */
      whatsappUnchecked,
      whatsappAvailable: !!this.deps.whatsapp,
      canCheckWhatsapp: typeof this.deps.whatsapp?.checkNumbers === 'function',
    };
  }

  /**
   * Sends to an audience with no user check: the caller has already authorised it, either a member
   * who asked just now or a scheduled send whose creator asked earlier (ADR 030).
   */
  async run(eventId: string, input: SendInput): Promise<SendSummary> {
    const { event, kind, picked } = await this.pick(eventId, input);
    assertContributionsOpen(event, input.cardKind);
    const now = this.deps.now();

    // Reminders only make sense before the day, and only once in a while per guest.
    let reminded = new Set<string>();
    let daysLeft: number | undefined;
    if (kind === 'reminder') {
      if (event.dateStart.getTime() <= now.getTime())
        throw new ApiError('conflict', 'The event has already happened');
      const dayOf = (d: Date) => Math.floor(toZoned(d, event.timezone).getTime() / 86_400_000);
      daysLeft = Math.max(0, dayOf(event.dateStart) - dayOf(now));
      reminded = await this.recentlyReminded(
        picked.map((p) => p.guest.id),
        now,
      );
    }

    const summary: SendSummary = {
      total: picked.length,
      sent: 0,
      failed: 0,
      skipped: 0,
      byChannel: { whatsapp: 0, sms: 0 },
      failures: [],
    };
    // Numbers nobody has checked are looked up first, where the WhatsApp line can, so a number without
    // WhatsApp goes straight to SMS ("Auto") or is skipped ("WhatsApp") instead of failing (ADR 064).
    if ((input.channel ?? 'auto') !== 'sms')
      await this.lookupWhatsapp(
        picked
          .map((p) => p.guest)
          .filter((g) => !g.whatsappStatus && g.inviteChannelPref !== 'print'),
      );
    const budget = await this.billing.budget(eventId);
    const fallback = input.whatsappFallbackToSms ?? true;
    for (const { guest, inv } of picked) {
      const channels = this.channelsFor(guest, input.channel ?? 'auto', fallback);
      // A guest who asked to stop reminders is never reminded, even when picked by hand.
      const skip =
        channels.length === 0 ||
        (kind === 'reminder' && (guest.remindersOptOut || reminded.has(guest.id)));
      if (skip) {
        summary.skipped++;
        continue;
      }
      // A first invitation is claimed before it goes out; a resend to someone already invited is not.
      const claimed = kind === 'invite' && this.unsent(inv);
      const takenElsewhere = kind === 'invite' && inv.status === 'queued' && !claimed;
      if (takenElsewhere || (claimed && !(await this.claim(inv)))) {
        summary.skipped++; // another send is reaching this guest right now
        continue;
      }
      let r: Awaited<ReturnType<DeliveryService['dispatch']>>;
      try {
        r = await this.dispatch(guest, inv, event, kind, channels, daysLeft, undefined, budget);
      } catch (e) {
        if (claimed) await this.unclaim(inv);
        throw e;
      }
      if (claimed && !r.ok) await this.unclaim(inv);
      if (r.ok) {
        summary.sent++;
        summary.byChannel[r.channel === 'whatsapp' ? 'whatsapp' : 'sms']++;
      } else {
        summary.failed++;
        summary.failures.push({ guestId: guest.id, error: r.error });
      }
    }
    return summary;
  }

  /**
   * "Tuma ujumbe wa majaribio": one message to the caller's own phone, so the host sees how cards
   * arrive before sending to guests. Free, nothing goes to a guest, and the number is never shown
   * in full or logged (§12).
   */
  async sendTest(eventId: string, userId: string, channel: MessageChannel) {
    await this.assertCanSend(eventId, userId);
    const [event] = await this.deps.db.select().from(events).where(eq(events.id, eventId));
    const [me] = await this.deps.db.select().from(users).where(eq(users.id, userId));
    if (!event || !me) throw new ApiError('not_found', 'Event not found');
    const to = me.phoneE164;
    // The channel asked for, never a paid SMS in place of WhatsApp (ADR 064).
    const effective: MessageChannel = channel;
    const p = this.provider(effective, to, event.country);
    if (!p) throw new ApiError('validation', 'This channel is not available', { field: 'channel' });
    const brand = await new BrandingService(this.deps).businessName();
    const [a = '', b = ''] = event.coupleNames.split('&').map((x) => x.trim());
    const hosts = hostNames(a, b);
    const locale = event.languageDefault;
    const siteBase = shortBaseFor(this.deps.config, event.country);
    const when = dateText(event.dateStart, locale, event.timezone);
    const link = `${siteBase}/s/TEST-01`;
    const mediaUrl = `${siteBase}/api/card-image?preview=1&locale=${encodeURIComponent(locale)}&code=TEST-01&partnerA=${encodeURIComponent(a || event.title)}${b ? `&partnerB=${encodeURIComponent(b)}` : ''}`;
    const testTemplate: MessageTemplate | undefined =
      effective === 'whatsapp'
        ? {
            kind: 'invite',
            locale,
            country: event.country,
            params: [defaultEventTitle(event.eventKind, hosts, locale), when, link, 'TEST-01'],
            hosts: { a: a || event.title, b, joined: hosts || event.title },
            mediaUrl,
          }
        : undefined;
    const r = await this.attempt(
      p,
      to,
      `${brand}: ujumbe wa majaribio kwa ${event.title}. Wageni wako watapokea kadi zao hivi.`,
      testTemplate,
    );
    await recordAudit(this.deps.db, {
      eventId,
      actorId: userId,
      action: 'send.test',
      entity: 'event',
      entityId: eventId,
      diff: { channel: effective, provider: p.name, ok: r.ok, ...(r.ok ? {} : { error: r.error }) },
    });
    if (!r.ok) throw new ApiError('unavailable', `The test message could not be sent (${r.error})`);
    return { to: `…${to.slice(-3)} (${effective === 'whatsapp' ? 'WhatsApp' : 'SMS'})` };
  }

  /**
   * Looks up whether guests' numbers have WhatsApp (ADR 064) and remembers the answer, so "Auto" sends
   * go straight to SMS for numbers without it. Without `force`, only numbers nobody has checked are
   * asked about. Nothing is sent. Not every WhatsApp line can do this (the Cloud API cannot).
   */
  async checkWhatsapp(
    eventId: string,
    userId: string,
    opts: { guestIds?: string[]; force?: boolean } = {},
  ) {
    await this.assertCanSend(eventId, userId);
    if (typeof this.deps.whatsapp?.checkNumbers !== 'function')
      throw new ApiError('validation', 'This WhatsApp line cannot check numbers', {
        reason: 'whatsapp_check_unavailable',
      });
    const rows = await this.deps.db
      .select()
      .from(guests)
      .where(
        and(
          eq(guests.eventId, eventId),
          isNull(guests.deletedAt),
          isNotNull(guests.phoneE164),
          opts.guestIds ? inArray(guests.id, opts.guestIds) : undefined,
          opts.force ? undefined : isNull(guests.whatsappStatus),
        ),
      )
      .limit(WHATSAPP_CHECK_MAX);
    const found = await this.lookupWhatsapp(rows, true);
    return {
      checked: rows.length,
      onWhatsapp: found.yes,
      notOnWhatsapp: found.no,
      unknown: rows.length - found.yes - found.no,
    };
  }

  /**
   * Asks the WhatsApp line about these guests' numbers and stores the answers on the guests (and on
   * the rows passed in). `strict` turns a failed lookup into an error; otherwise it is ignored and
   * WhatsApp is simply tried as before.
   */
  private async lookupWhatsapp(
    list: (typeof guests.$inferSelect)[],
    strict = false,
  ): Promise<{ yes: number; no: number }> {
    const wa = this.deps.whatsapp;
    const todo = list.filter((g) => g.phoneE164).slice(0, WHATSAPP_CHECK_MAX);
    if (!wa?.checkNumbers || todo.length === 0) return { yes: 0, no: 0 };
    let answers: Map<string, boolean>;
    try {
      answers = await wa.checkNumbers([...new Set(todo.map((g) => g.phoneE164!))]);
    } catch (e) {
      if (!strict) return { yes: 0, no: 0 };
      if (this.deps.config.logRequests)
        console.warn(
          JSON.stringify({
            level: 'warn',
            msg: 'whatsapp number check failed',
            provider: wa.name,
            error: e instanceof Error ? e.message : String(e),
          }),
        );
      throw new ApiError('unavailable', 'WhatsApp numbers could not be checked right now');
    }
    const yes: string[] = [];
    const no: string[] = [];
    for (const g of todo) {
      const has = answers.get(g.phoneE164!);
      if (has === undefined) continue;
      (has ? yes : no).push(g.id);
      g.whatsappStatus = has ? 'yes' : 'no';
    }
    await this.setWhatsappStatus(yes, 'yes');
    await this.setWhatsappStatus(no, 'no');
    return { yes: yes.length, no: no.length };
  }

  /**
   * The last message each guest got, grouped the way the organiser thinks about it (ADR 064):
   * `sent` (the provider took it, no delivery report yet), `delivered` (delivered or read) and
   * `failed`. One row per guest, newest first; no message text and never a phone number.
   */
  async messageStatus(eventId: string, userId: string, status?: MessageBucket) {
    await this.assertCanSend(eventId, userId);
    const rows = await this.deps.db
      .selectDistinctOn([messageLog.guestId], {
        id: messageLog.id,
        guestId: messageLog.guestId,
        channel: messageLog.channel,
        kind: messageLog.kind,
        status: messageLog.status,
        error: messageLog.error,
        createdAt: messageLog.createdAt,
        guestName: guests.displayName,
        cardKind: guests.cardKind,
        phone: guests.phoneE164,
        whatsappStatus: guests.whatsappStatus,
      })
      .from(messageLog)
      .innerJoin(guests, eq(guests.id, messageLog.guestId))
      .where(and(eq(guests.eventId, eventId), isNull(guests.deletedAt)))
      .orderBy(messageLog.guestId, desc(messageLog.createdAt), desc(messageLog.id));
    const counts: Record<MessageBucket, number> = { sent: 0, delivered: 0, failed: 0 };
    const items = rows
      .map((r) => {
        const bucket = bucketOf(r.status);
        counts[bucket]++;
        return {
          id: r.id,
          guestId: r.guestId,
          guestName: r.guestName,
          cardKind: r.cardKind,
          channel: r.channel,
          kind: followUpKind(r.kind),
          status: bucket,
          read: r.status === 'read',
          error: r.error ? safeError(r.error) : null,
          hasPhone: !!r.phone,
          whatsappStatus: (r.whatsappStatus === 'yes' || r.whatsappStatus === 'no'
            ? r.whatsappStatus
            : null) as 'yes' | 'no' | null,
          createdAt: r.createdAt.toISOString(),
        };
      })
      .filter((r) => !status || r.status === status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      counts,
      items,
      whatsappAvailable: !!this.deps.whatsapp,
      canCheckWhatsapp: typeof this.deps.whatsapp?.checkNumbers === 'function',
    };
  }

  /** Funnel counts by invitation status (§7.7). */
  async stats(eventId: string, userId: string) {
    await this.eventsSvc.role(eventId, userId);
    const rows = await this.deps.db
      .select({ status: invitations.status, n: sql<number>`count(*)::int` })
      .from(invitations)
      .innerJoin(guests, eq(guests.id, invitations.guestId))
      .where(
        and(
          eq(guests.eventId, eventId),
          isNull(guests.deletedAt),
          eq(guests.cardKind, 'invitation'),
        ),
      )
      .groupBy(invitations.status);
    const byStatus: Record<string, number> = {};
    for (const r of rows) byStatus[r.status] = r.n;
    const total = rows.reduce((n, r) => n + r.n, 0);
    const failedGuests = await this.deps.db
      .selectDistinct({ guestId: messageLog.guestId })
      .from(messageLog)
      .innerJoin(guests, eq(guests.id, messageLog.guestId))
      .innerJoin(invitations, eq(invitations.guestId, guests.id))
      .where(
        and(
          eq(guests.eventId, eventId),
          eq(messageLog.status, 'failed'),
          inArray(invitations.status, ['created', 'queued']),
        ),
      );
    const [people] = await this.deps.db
      .select({ n: sql<number>`coalesce(sum(${invitations.rsvpPartySize}), 0)::int` })
      .from(invitations)
      .innerJoin(guests, eq(guests.id, invitations.guestId))
      .where(
        and(
          eq(guests.eventId, eventId),
          isNull(guests.deletedAt),
          eq(guests.cardKind, 'invitation'),
          inArray(invitations.status, ['confirmed', 'checked_in']),
        ),
      );
    const [feature] = await this.deps.db
      .select({ n: sql<number>`count(*)::int` })
      .from(guests)
      .where(
        and(eq(guests.eventId, eventId), isNull(guests.deletedAt), eq(guests.hasSmartphone, false)),
      );
    const [contrib] = await this.deps.db
      .select({ n: sql<number>`count(*)::int` })
      .from(guests)
      .where(
        and(
          eq(guests.eventId, eventId),
          isNull(guests.deletedAt),
          eq(guests.cardKind, 'contribution'),
        ),
      );
    return {
      total,
      byStatus,
      /** Guests who only receive a contribution card (not counted in the invitation funnel). */
      contributionGuests: contrib?.n ?? 0,
      failedMessages: failedGuests.length,
      headcountConfirmed: people?.n ?? 0,
      featurePhoneGuests: feature?.n ?? 0,
    };
  }
}
