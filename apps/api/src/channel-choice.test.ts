import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { events, guests, invitations, messageLog } from '@harusi/db';
import type { MessagingProvider } from '@harusi/messaging';
import { DeliveryService } from './services/delivery';
import { EventService } from './services/events';
import { api, createTestContext, loginAs, type TestContext } from './testing/test-app';

/** ADR 064: a picked channel is the only one used; numbers without WhatsApp are learnt and skipped. */
let ctx: TestContext;
let delivery: DeliveryService;
beforeEach(async () => {
  ctx = await createTestContext({ env: { AUTH_SMS_COUNTRIES: 'none' } });
  delivery = new DeliveryService(ctx.deps, new EventService(ctx.deps));
});
afterEach(() => ctx.close());

const HOUR = 3_600_000;

async function setup(phone: string) {
  const owner = await loginAs(ctx, phone);
  const ev = (
    await api(ctx, 'POST', '/v1/events', {
      token: owner.accessToken,
      body: {
        title: 'Harusi',
        coupleNames: 'Asha & Juma',
        dateStart: new Date(ctx.clock.now + 60 * 24 * HOUR).toISOString(),
      },
    })
  ).body!;
  await ctx.db.update(events).set({ status: 'active' }).where(eq(events.id, ev.id));
  ctx.sms.sent.length = 0;
  ctx.whatsapp.sent.length = 0;
  return { ev, t: owner.accessToken };
}
const add = async (evId: string, t: string, body: Record<string, unknown>) =>
  (
    await api(ctx, 'POST', `/v1/events/${evId}/guests`, {
      token: t,
      body: { language: 'sw', ...body },
    })
  ).body!;
const send = (evId: string, t: string, body: Record<string, unknown>) =>
  api(ctx, 'POST', `/v1/events/${evId}/invitations/send`, { token: t, body });
const hook = (body: unknown) =>
  ctx.app.request('/v1/webhooks/whatsapp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-webhook-secret': 'hook-secret-for-tests' },
    body: JSON.stringify(body),
  });
/** The guest's WhatsApp message (each test sends at most one per guest). */
const waLog = async (guestId: string) =>
  (
    await ctx.db
      .select()
      .from(messageLog)
      .where(and(eq(messageLog.guestId, guestId), eq(messageLog.channel, 'whatsapp')))
  ).at(-1)!;
const guestRow = async (id: string) =>
  (await ctx.db.select().from(guests).where(eq(guests.id, id)))[0]!;

describe('the channel the organiser picks is the only one used', () => {
  it('WhatsApp picked: no SMS inline, from the failure webhook, from the 6-hour job, or for reminders', async () => {
    const { ev, t } = await setup('0778000001');
    const g = await add(ev.id, t, { displayName: 'Bibi WhatsApp', phone: '0714000001' });

    // even with the old "backup" flag on, a picked channel stays that channel
    ctx.fail.wa = () => true;
    const failed = await send(ev.id, t, {
      target: 'remaining',
      channel: 'whatsapp',
      whatsappFallbackToSms: true,
    });
    expect(failed.body).toMatchObject({ sent: 0, failed: 1, byChannel: { sms: 0 } });
    expect(ctx.sms.sent).toHaveLength(0);

    ctx.fail.wa = () => false;
    await send(ev.id, t, { target: 'remaining', channel: 'whatsapp' });
    expect(ctx.whatsapp.sent).toHaveLength(1);
    const [inv] = await ctx.db.select().from(invitations).where(eq(invitations.guestId, g.id));
    expect(inv).toMatchObject({ status: 'sent', channelLast: 'whatsapp', smsFallback: false });

    // Meta/Evolution report the WhatsApp message failed later: no SMS behind the organiser's back
    await hook({ data: { keyId: (await waLog(g.id)).providerMsgId, status: 'ERROR' } });
    expect(ctx.sms.sent).toHaveLength(0);

    // a reminder the organiser sends to everyone follows the same rule
    const rem = await send(ev.id, t, { target: 'all', kind: 'reminder', channel: 'whatsapp' });
    expect(rem.body).toMatchObject({ byChannel: { whatsapp: 1, sms: 0 } });

    ctx.clock.now += 7 * HOUR;
    expect(await delivery.fallbackUndelivered(6)).toEqual({ sent: 0, failed: 0 });
    expect(ctx.sms.sent).toHaveLength(0);
  });

  it('SMS picked: SMS only, never WhatsApp', async () => {
    const { ev, t } = await setup('0778000002');
    await add(ev.id, t, { displayName: 'Mzee Simu', phone: '0714000002' });
    const r = await send(ev.id, t, { target: 'remaining', channel: 'sms' });
    expect(r.body).toMatchObject({ sent: 1, byChannel: { whatsapp: 0, sms: 1 } });
    expect(ctx.whatsapp.sent).toHaveLength(0);
  });

  it('Auto keeps the SMS backup: a failed WhatsApp invitation gets one SMS', async () => {
    const { ev, t } = await setup('0778000003');
    const g = await add(ev.id, t, { displayName: 'Auto Guest', phone: '0714000003' });
    await send(ev.id, t, { target: 'remaining', channel: 'auto' });
    expect(ctx.whatsapp.sent).toHaveLength(1);
    await hook({ data: { keyId: (await waLog(g.id)).providerMsgId, status: 'ERROR' } });
    expect(ctx.sms.sent).toHaveLength(1);
  });
});

describe('who has WhatsApp (ADR 064)', () => {
  it('looks numbers up before an Auto send: no WhatsApp goes straight to SMS, WhatsApp-only skips it', async () => {
    const { ev, t } = await setup('0778000004');
    const yes = await add(ev.id, t, { displayName: 'Ana WhatsApp', phone: '0714000004' });
    const no = await add(ev.id, t, { displayName: 'Hana WhatsApp', phone: '0714000005' });
    ctx.whatsapp.notOnWhatsapp.add('+255714000005');

    const preview = await api(ctx, 'POST', `/v1/events/${ev.id}/invitations/preview`, {
      token: t,
      body: { target: 'remaining', channel: 'auto' },
    });
    expect(preview.body).toMatchObject({ whatsappUnchecked: 2, canCheckWhatsapp: true });

    const r = await send(ev.id, t, { target: 'remaining', channel: 'auto' });
    expect(r.body).toMatchObject({ sent: 2, byChannel: { whatsapp: 1, sms: 1 } });
    // WhatsApp was never tried for the number without it
    expect(ctx.whatsapp.sent.map((m) => m.to)).toEqual(['+255714000004']);
    expect(ctx.sms.sent.map((m) => m.to)).toEqual(['+255714000005']);
    expect((await guestRow(yes.id)).whatsappStatus).toBe('yes');
    expect((await guestRow(no.id)).whatsappStatus).toBe('no');

    // picking WhatsApp now leaves that guest out, and the preview says so
    const p = await api(ctx, 'POST', `/v1/events/${ev.id}/invitations/preview`, {
      token: t,
      body: { target: { guestIds: [yes.id, no.id] }, channel: 'whatsapp' },
    });
    expect(p.body).toMatchObject({
      total: 2,
      byChannel: { whatsapp: 1, sms: 0, print: 0 },
      notOnWhatsapp: 1,
      whatsappUnchecked: 0,
    });
  });

  it('learns from a WhatsApp failure when the line cannot look numbers up', async () => {
    const { ev, t } = await setup('0778000005');
    const g = await add(ev.id, t, { displayName: 'Hana Tena', phone: '0714000006' });
    ctx.whatsapp.notOnWhatsapp.add('+255714000006');
    const fake = ctx.whatsapp;
    const noLookup: MessagingProvider = {
      name: 'fake',
      channel: 'whatsapp',
      send: (to, body, tpl) => fake.send(to, body, tpl),
    };
    ctx.deps.whatsapp = noLookup;
    const r = await send(ev.id, t, { target: 'remaining', channel: 'auto' });
    expect(r.body).toMatchObject({ sent: 1, byChannel: { sms: 1 } });
    expect((await guestRow(g.id)).whatsappStatus).toBe('no');
    // the failed attempt was logged once: a number without WhatsApp is not retried
    const logs = await ctx.db.select().from(messageLog).where(eq(messageLog.guestId, g.id));
    expect(logs.map((l) => [l.channel, l.status])).toEqual([
      ['whatsapp', 'failed'],
      ['sms', 'sent'],
    ]);
  });

  it('checks numbers on request: unchecked ones only, all of them when forced', async () => {
    const { ev, t } = await setup('0778000006');
    await add(ev.id, t, { displayName: 'Moja', phone: '0714000007' });
    await add(ev.id, t, { displayName: 'Mbili', phone: '0714000008' });
    await add(ev.id, t, { displayName: 'Bila Simu' });
    ctx.whatsapp.notOnWhatsapp.add('+255714000008');
    const check = (body: Record<string, unknown>) =>
      api(ctx, 'POST', `/v1/events/${ev.id}/guests/whatsapp-check`, { token: t, body });

    expect((await check({})).body).toEqual({
      checked: 2,
      onWhatsapp: 1,
      notOnWhatsapp: 1,
      unknown: 0,
    });
    expect((await check({})).body).toMatchObject({ checked: 0 });
    expect((await check({ force: true })).body).toMatchObject({ checked: 2 });
    expect(ctx.whatsapp.checked).toBe(4);

    ctx.deps.whatsapp = undefined;
    const none = await check({});
    expect(none.status).toBe(400);
    expect(none.body).toMatchObject({
      error: { details: { reason: 'whatsapp_check_unavailable' } },
    });
  });
});

describe('message status page (ADR 064)', () => {
  it("groups each guest's last message as sent, delivered or failed, without phone numbers", async () => {
    const { ev, t } = await setup('0778000007');
    const delivered = await add(ev.id, t, { displayName: 'Amefika', phone: '0714000010' });
    const failed = await add(ev.id, t, { displayName: 'Haikufika', phone: '0714000011' });
    await add(ev.id, t, { displayName: 'Inasubiri', phone: '0714000012' });
    await add(ev.id, t, { displayName: 'Hakutumiwa' });

    ctx.fail.sms = (to) => to === '+255714000011';
    await send(ev.id, t, { target: 'remaining', channel: 'sms' });
    await send(ev.id, t, { target: { guestIds: [delivered.id] }, channel: 'whatsapp' });
    // read on the phone (set directly: the SMS and WhatsApp fakes can hand out the same message id)
    await ctx.db
      .update(messageLog)
      .set({ status: 'read' })
      .where(eq(messageLog.id, (await waLog(delivered.id)).id));

    const all = await api(ctx, 'GET', `/v1/events/${ev.id}/messages`, { token: t });
    expect(all.status).toBe(200);
    expect(all.body).toMatchObject({
      counts: { sent: 1, delivered: 1, failed: 1 },
      whatsappAvailable: true,
      canCheckWhatsapp: true,
    });
    const items = (all.body as { items: Record<string, unknown>[] }).items;
    expect(items).toHaveLength(3);
    expect(items.find((i) => i.guestId === delivered.id)).toMatchObject({
      status: 'delivered',
      read: true,
      channel: 'whatsapp',
      kind: 'invite',
      whatsappStatus: 'yes',
    });
    expect(JSON.stringify(all.body)).not.toContain('+255');

    const onlyFailed = await api(ctx, 'GET', `/v1/events/${ev.id}/messages?status=failed`, {
      token: t,
    });
    expect((onlyFailed.body as { items: unknown[] }).items).toEqual([
      expect.objectContaining({
        guestId: failed.id,
        guestName: 'Haikufika',
        status: 'failed',
        channel: 'sms',
        hasPhone: true,
        error: 'fake provider failure',
      }),
    ]);
    expect(
      (await api(ctx, 'GET', `/v1/events/${ev.id}/messages?status=lost`, { token: t })).status,
    ).toBe(400);
  });
});
