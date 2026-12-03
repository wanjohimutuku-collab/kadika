/** Provider interfaces (§12): every external messaging provider sits behind one of these. */
export type MessageChannel = 'whatsapp' | 'sms';

export interface SendResult {
  providerMsgId: string;
  /** Provider cost in the event's currency (TZS today) when known. */
  cost?: number;
}

/**
 * Structured form of a message, for providers that need an approved template (WhatsApp Cloud API
 * business-initiated messages). Providers that send free text ignore it.
 */
export interface MessageTemplate {
  kind: 'invite' | 'reminder' | 'pledge' | 'contribution' | 'memories' | 'otp';
  locale: 'sw' | 'en';
  /** Event country (`TZ`, `KE`): picks the approved template and its parameter layout (ADR 026). */
  country?: string;
  /**
   * Positional values for {{1}}…{{n}} (ADR 063, every country): invite = event, date, link, code;
   * reminder = event, days, link, code; contribution = event, sender, link; pledge = name, hosts,
   * pledged, balance, link; kumbukumbu (ADR 050) = hosts, link. "Event" is the kind and hosts in the
   * guest's language, e.g. "Harusi ya Neema & Baraka".
   */
  params: string[];
  /**
   * The hosts, for templates approved before ADR 063 that still name them where `params` has the
   * event: the WhatsApp provider rebuilds that layout from these (Tanzania: A, B; Kenya and
   * contribution: A & B), so a template still live during a rollout keeps working.
   */
  hosts?: { a: string; b: string; joined: string };
  /** Optional card image URL to attach as media (e.g. Evolution API media message). */
  mediaUrl?: string;
}

export interface MessagingProvider {
  readonly name: string;
  readonly channel: MessageChannel;
  /** Throws on failure; callers record the error in `message_log`. */
  send(to: string, body: string, template?: MessageTemplate): Promise<SendResult>;
  /**
   * WhatsApp providers that can look numbers up (ADR 064): which of these E.164 numbers have a
   * WhatsApp account. A number the provider did not answer for is left out of the map. Nothing is
   * sent. The WhatsApp Cloud API has no such lookup, so it does not implement this.
   */
  checkNumbers?(numbers: string[]): Promise<Map<string, boolean>>;
}

/** The error a WhatsApp provider throws when the number has no WhatsApp account (ADR 064). */
export const NOT_ON_WHATSAPP = 'not_on_whatsapp';

/** True when a provider error or failure report says the number is not on WhatsApp. */
export function isNotOnWhatsapp(error: string | null | undefined): boolean {
  if (!error) return false;
  return error.includes(NOT_ON_WHATSAPP) || /"?exists"?\s*:\s*false/i.test(error);
}

export interface SentMessage {
  template?: MessageTemplate;
  to: string;
  body: string;
  channel: MessageChannel;
  at: Date;
}

/**
 * In-memory provider for tests and local dev (§12). Optionally fails for chosen numbers so retry and
 * fallback logic can be exercised without a gateway.
 */
export class FakeMessagingProvider implements MessagingProvider {
  readonly name = 'fake';
  readonly sent: SentMessage[] = [];
  /** Numbers the fake WhatsApp lookup says have no account; every other number has one. */
  readonly notOnWhatsapp = new Set<string>();
  /** How many numbers the lookup was asked about, so tests can see that nothing is checked twice. */
  checked = 0;
  private counter = 0;

  constructor(
    readonly channel: MessageChannel = 'sms',
    private readonly failFor: (to: string) => boolean = () => false,
    /** Message ids look like `<idPrefix>-1`; separate fakes use separate prefixes so ids never collide. */
    private readonly idPrefix = 'fake',
  ) {}

  async checkNumbers(numbers: string[]): Promise<Map<string, boolean>> {
    this.checked += numbers.length;
    return new Map(numbers.map((n) => [n, !this.notOnWhatsapp.has(n)]));
  }

  async send(to: string, body: string, template?: MessageTemplate): Promise<SendResult> {
    if (this.channel === 'whatsapp' && this.notOnWhatsapp.has(to)) throw new Error(NOT_ON_WHATSAPP);
    if (this.failFor(to)) throw new Error('fake provider failure');
    this.sent.push({ to, body, template, channel: this.channel, at: new Date() });
    return {
      providerMsgId: `${this.idPrefix}-${++this.counter}`,
      cost: this.channel === 'sms' ? 25 : 0,
    };
  }

  /** The last body sent to a number — tests read OTP codes from here. */
  lastTo(to: string): string | undefined {
    return [...this.sent].reverse().find((m) => m.to === to)?.body;
  }
}
export * from './evolution';
export * from './nextsms';
export * from './africastalking';
export * from './whatsapp-cloud';
