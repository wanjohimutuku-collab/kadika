# 064 — A picked channel is the only one used; who has WhatsApp is checked; message status page

Date: 2026-12-04 · Status: accepted

## Context

Picking **WhatsApp** on the Send page did not mean WhatsApp only. SMS crept in from three places:

1. the "If WhatsApp fails, send SMS" switch was on by default and applied to a picked channel too;
2. the delivery webhook sent an SMS as soon as Meta or Evolution reported a WhatsApp invitation failed;
3. the 6-hour job sent an SMS for every WhatsApp invitation without a delivery report. This hit lines that
   send few reports, such as Evolution.

Automatic reminders and pledge reminders also added SMS after WhatsApp. Each of these SMS costs money,
and the organiser had picked WhatsApp to avoid that cost.

Organisers could not see how their messages were doing. The progress screen showed one send and never
showed "delivered", and a guest's messages were only visible on that guest's page.

## Decision

- **A picked channel is the only one used.** `channel: 'whatsapp'` sends WhatsApp only, and `'sms'` sends
  SMS only, whatever `whatsappFallbackToSms` says. The flag now applies to `auto` ("Per guest") only, and
  the web and mobile apps show the switch only for that choice. With no WhatsApp line, a send with
  WhatsApp picked is refused (`400 whatsapp_unavailable`) rather than sent by SMS. The test message
  follows the same rule.
- **`invitations.sms_fallback`** records whether the last send to the guest allowed an SMS after WhatsApp.
  It is true only for an `auto` send with the backup on. The failure webhook, the 6-hour job, automatic
  reminders and pledge reminders all check it (`followUpChannels`). A retry from the progress screen
  uses the job's own channel.
- **Who has WhatsApp.** `guests.whatsapp_status` (`yes` / `no` / null) is learnt in three ways:
  - a lookup through `MessagingProvider.checkNumbers`. Evolution's `chat/whatsappNumbers` does this in
    batches of 50 and sends nothing. The Cloud API has no lookup, so it does not implement it;
  - a delivered or read WhatsApp message marks the number `yes`;
  - a WhatsApp failure that says the number has no account (`not_on_whatsapp`, Evolution's
    `exists: false`) marks it `no`, and the send is not retried.
- **When numbers are checked.** Unchecked numbers are looked up just before a non-SMS send. Organisers
  can also run the lookup from the Send or status page (`POST /v1/events/:id/guests/whatsapp-check`,
  5 runs per 10 minutes, because heavy lookups can get a line flagged). `auto` sends straight to SMS
  for `no`. A WhatsApp-only send skips `no`, and the preview counts those guests (`notOnWhatsapp`).
- **"Active" is not knowable.** No provider says whether someone uses WhatsApp. The closest signal is a
  read receipt, so the status page shows **Read** next to Delivered.
- **Message status page** (`/app/e/:id/send/status`, `GET /v1/events/:id/messages`). It lists each
  guest's last message under All / Sent (no report yet) / Delivered (or Read) / Failed. Each row shows the
  channel, whether the guest has WhatsApp, and a short reason for a failure. Invitations and reminders
  can be sent again by WhatsApp or by SMS, for one guest or for a selection. A resend uses only the
  channel picked there. The page refreshes every 15 seconds, and gate agents cannot open it. Errors
  that look like phone numbers are masked.

## Consequences

- An organiser who picks WhatsApp and wants SMS for guests without it should pick "Per guest". The
  Send page says this when guests would be skipped.
- Existing invitations keep `sms_fallback = true` (the column default), so sends made before this
  change keep the fallback they were sent with.
- `whatsapp_status` is per guest, not per phone number. The same number on two events is checked twice.
