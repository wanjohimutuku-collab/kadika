import type { PurchaseView } from '@harusi/api-client';

/** What the order page says: a bank or cash order is never thanked for a payment nobody has seen. */
export type PurchaseOutcome = 'paid' | 'gift' | 'waiting' | 'ordered' | 'failed' | 'cancelled';

export function purchaseOutcome(p: Pick<PurchaseView, 'status' | 'method'>): PurchaseOutcome {
  if (p.status === 'pending') return p.method === 'mobile' ? 'waiting' : 'ordered';
  if (p.status === 'paid') return p.method === 'grant' ? 'gift' : 'paid';
  return p.status;
}

export const purchasePath = (eventId: string, purchaseId: string) =>
  `/app/e/${eventId}/billing/asante/${purchaseId}`;

export type NextStep = 'addGuests' | 'sendCards' | 'sendReminders' | 'writeSms';

/** Where the credit just bought is used. `cardsToGenerate`: guests still without a card. */
export function nextStep(
  eventId: string,
  p: Pick<PurchaseView, 'adds'>,
  opts: { smsOnly: boolean; cardsToGenerate: number },
): { key: NextStep; href: string } {
  const base = `/app/e/${eventId}`;
  if (opts.smsOnly) return { key: 'writeSms', href: `${base}/sms/compose` };
  if (p.adds.cards === 0) return { key: 'sendReminders', href: `${base}/send` };
  return opts.cardsToGenerate > 0
    ? { key: 'sendCards', href: `${base}/send` }
    : { key: 'addGuests', href: `${base}/guests/import` };
}

/** Check often for the first two minutes, then slowly: a late gateway answer can take a while. */
export const pollInterval = (outcome: PurchaseOutcome | null, checks: number): number | false =>
  outcome === 'waiting' ? (checks < 30 ? 4_000 : 20_000) : false;
