# 063 — One WhatsApp template set for every occasion and country

Date: 2026-11-30 · Status: accepted

## Context

The invite and reminder templates were written for weddings with two hosts: Tanzania sent `{{1}} na {{2}}`
(host A and host B), Kenya sent one `hosts` field (ADR 026), so each country needed its own approved
templates. Organisers also run ubarikio (confirmation), mahafali (graduation) and birthday events, which
have one celebrant and read wrongly as "sherehe ya Asha na —".

## Decision

- **Ubarikio / Confirmation, Mahafali / Graduation and Siku ya Kuzaliwa / Birthday are known event kinds**
  next to Harusi, Send-off, Uchumba and Kampuni (`EVENT_KINDS` in `packages/schemas/src/domain.ts`).
  "Kipaimara" is read as Ubarikio. Swahili agreement: "Ubarikio wa", "Mahafali ya", "Siku ya Kuzaliwa ya".
  They map to occasion `other`, so contributions stay available by default.
- **One template per kind for all countries.** Invite, reminder and contribution put the whole event name in
  `{{1}}`, in the guest's language (`defaultEventTitle`: "Harusi ya Neema & Baraka", "Ubarikio wa Asha"):
  - invite: event, date, card link, card number
  - reminder: event, days left, card link, card number
  - contribution: event, sender, card link
- The fixed text never names an occasion ("Tukio / Event: {{1}}"), so Meta reviews one wording that fits
  every kind. Pledge, memories and OTP are unchanged.
- Kenya uses the same templates: leave the `_KE` variables empty. Ops "Send test" falls back to the main
  list for a Kenyan number.

## Consequences

- The code sends four parameters for invite and reminder. Templates approved with the old layout
  (`kadisasa_card` five parameters, `kadisasa_card_ke` with hosts in `{{1}}`) must not be live when this
  ships. Order: submit `kadisasa_card_image`, `kadisasa_reminder_image`, `kadisasa_contribution_image`;
  wait for approval; then deploy and set `WHATSAPP_TEMPLATE_INVITE`, `_REMINDER`, `_CONTRIBUTION` to the
  new names and clear the `_KE` invite, reminder and contribution variables in the same change. Until
  then a failed template send falls back to SMS.
- Supersedes the two-host Tanzanian layout and the separate Kenyan invite/reminder layout from ADR 026.
- Rollout bridge (2026-12-02): the code shipped while production still named `kadisasa_card`, so every
  Tanzanian invite failed with 132000. Messages now also carry the hosts, and the WhatsApp provider fills
  the pre-063 templates (`kadisasa_card`, `kadisasa_reminder`, `kadisasa_card_ke`, `kadisasa_reminder_ke`,
  `kadisasa_contribution`) in their old layout. Switching the env names to the new templates needs no
  deploy; remove the bridge once no environment names an old template.
