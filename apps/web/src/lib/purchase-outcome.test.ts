import { describe, expect, it } from 'vitest';
import { nextStep, pollInterval, purchaseOutcome, purchasePath } from './purchase-outcome';

describe('purchaseOutcome', () => {
  it.each([
    ['paid', 'mobile', 'paid'],
    ['paid', 'manual', 'paid'],
    ['paid', 'grant', 'gift'],
    ['pending', 'mobile', 'waiting'],
    ['pending', 'manual', 'ordered'],
    ['failed', 'mobile', 'failed'],
    ['cancelled', 'manual', 'cancelled'],
  ] as const)('%s by %s is %s', (status, method, expected) => {
    expect(purchaseOutcome({ status, method })).toBe(expected);
  });
});

describe('nextStep', () => {
  const cards = { adds: { cards: 100, messages: 400 } };
  const pack = { adds: { cards: 0, messages: 100 } };
  const go = (p: typeof cards, smsOnly: boolean, cardsToGenerate: number) =>
    nextStep('e1', p, { smsOnly, cardsToGenerate });

  it('sends cards when guests are waiting for one, otherwise adds guests', () => {
    expect(go(cards, false, 3)).toEqual({ key: 'sendCards', href: '/app/e/e1/send' });
    expect(go(cards, false, 0)).toEqual({ key: 'addGuests', href: '/app/e/e1/guests/import' });
  });
  it('points reminder packs at sending, and SMS-only accounts at the composer', () => {
    expect(go(pack, false, 3).key).toBe('sendReminders');
    expect(go(pack, true, 0)).toEqual({ key: 'writeSms', href: '/app/e/e1/sms/compose' });
  });
});

describe('pollInterval', () => {
  it('polls only while a phone payment is waiting, and slows down', () => {
    expect(pollInterval('waiting', 0)).toBe(4_000);
    expect(pollInterval('waiting', 30)).toBe(20_000);
    for (const o of ['paid', 'ordered', 'failed', null] as const)
      expect(pollInterval(o, 0)).toBe(false);
  });
});

it('builds the order page path', () => {
  expect(purchasePath('e1', 'p1')).toBe('/app/e/e1/billing/asante/p1');
});
