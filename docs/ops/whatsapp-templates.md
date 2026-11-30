# WhatsApp Cloud API templates

Every business-initiated WhatsApp message (invitations, reminders, pledge reminders, contribution
cards, kumbukumbu, login codes) must use a template Meta has approved. Without one the Cloud provider
sends plain text, which WhatsApp only delivers inside a 24-hour customer window, so the guest gets the
SMS fallback instead (ADR 020).

Source of truth: [`infra/whatsapp/templates.json`](../../infra/whatsapp/templates.json). Submit them
with [`infra/ops/whatsapp-templates.ps1`](../../infra/ops/whatsapp-templates.ps1). Each template is
created in Swahili (`sw`) and English (`en`) under the same name; the API picks the guest's language.

## The 8 templates (16 with both languages)

| Name                          | Kind         | Category       | Image header | Env var(s)                                                    |
| ----------------------------- | ------------ | -------------- | ------------ | ------------------------------------------------------------- |
| `kadisasa_card_image`         | invite       | Utility        | yes          | `WHATSAPP_TEMPLATE_INVITE`                                    |
| `kadisasa_reminder_image`     | reminder     | Utility        | yes          | `WHATSAPP_TEMPLATE_REMINDER`                                  |
| `kadisasa_card_ke`            | invite       | Utility        | yes          | `WHATSAPP_TEMPLATE_INVITE_KE`                                 |
| `kadisasa_reminder_ke`        | reminder     | Utility        | yes          | `WHATSAPP_TEMPLATE_REMINDER_KE`                               |
| `kadisasa_pledge`             | pledge       | Utility        | no           | `WHATSAPP_TEMPLATE_PLEDGE`, `WHATSAPP_TEMPLATE_PLEDGE_KE`     |
| `kadisasa_contribution_image` | contribution | Utility        | yes          | `WHATSAPP_TEMPLATE_CONTRIBUTION`, `..._CONTRIBUTION_KE`       |
| `kadisasa_memories`           | memories     | Marketing      | no           | `WHATSAPP_TEMPLATE_MEMORIES`, `WHATSAPP_TEMPLATE_MEMORIES_KE` |
| `kadisasa_otp`                | otp          | Authentication | no           | `WHATSAPP_TEMPLATE_OTP`, `WHATSAPP_TEMPLATE_OTP_KE`           |

Only invite and reminder differ by country: Tanzania sends two host names, Kenya one `hosts` field
(ADR 026). Pledge, contribution, memories and OTP have the same parameters in both countries, so one
template serves both. Set the `_KE` variables to the same names: once any `_KE` variable is set, Kenya
uses only its own list, and an empty entry there means plain text, then SMS.

## Parameters and wording

Order must match `apps/api/src/services/delivery.ts` and `auth/otp.ts`.

**invite** (TZ, `kadisasa_card_image`): {{1}} host A, {{2}} host B, {{3}} date, {{4}} card link, {{5}} card number

- sw: Taarifa ya kadi yako: kadi yako ya mwaliko wa sherehe ya {{1}} na {{2}} ya tarehe {{3}} imetolewa. Iangalie hapa: {{4}} Kumbukumbu ya kadi: {{5}}. Asante.
- en: Your card update: your invitation card for the celebration of {{1}} and {{2}} on {{3}} has been issued. View it here: {{4}} Card reference: {{5}}. Thank you.

**reminder** (TZ, `kadisasa_reminder_image`): {{1}} host A, {{2}} host B, {{3}} days left, {{4}} card link, {{5}} card number

- sw: Taarifa ya kadi yako: kadi yako ya mwaliko wa sherehe ya {{1}} na {{2}} itatumika baada ya siku {{3}}. Iangalie hapa: {{4}} Kumbukumbu ya kadi: {{5}}. Asante.
- en: Your card update: your invitation card for the celebration of {{1}} and {{2}} will be used in {{3}} days. View it here: {{4}} Card reference: {{5}}. Thank you.

**invite_ke** (`kadisasa_card_ke`): {{1}} hosts, {{2}} date, {{3}} card link, {{4}} card number

- sw: Kadi yako ya mwaliko kutoka kwa {{1}} kwa sherehe ya tarehe {{2}} iko tayari. Ifungue hapa: {{3}} Namba ya kadi yako ni {{4}}. Ionyeshe getini siku ya sherehe.
- en: Your invitation card from {{1}} for the celebration on {{2}} is ready. Open it here: {{3}} Your card number is {{4}}. Show it at the entrance on the day.

**reminder_ke**: {{1}} hosts, {{2}} days left, {{3}} card link, {{4}} card number

- sw: Ukumbusho: sherehe ya {{1}} ni baada ya siku {{2}}. Kadi yako ya mwaliko: {{3}} Namba ya kadi: {{4}}. Tunakusubiri.
- en: Reminder: the celebration hosted by {{1}} is in {{2}} days. Your invitation card: {{3}} Card number: {{4}}. We look forward to seeing you.

**pledge**: {{1}} guest name, {{2}} hosts, {{3}} pledged (with currency), {{4}} balance, {{5}} card link

- sw: Habari {{1}}, huu ni ukumbusho wa ahadi yako ya mchango kwa sherehe ya {{2}}. Ahadi: {{3}}. Salio: {{4}}. Angalia kadi yako hapa: {{5}} Asante kwa mchango wako.
- en: Hello {{1}}, this is a reminder of your pledge to the celebration of {{2}}. Pledged: {{3}}. Balance: {{4}}. View your card here: {{5}} Thank you for your support.

**contribution** (`kadisasa_contribution_image`): {{1}} hosts, {{2}} sender or committee, {{3}} card link

- sw: Taarifa ya kadi yako: kadi yako ya mchango kwa sherehe ya {{1}} imetumwa na {{2}}. Iangalie hapa: {{3}} Asante.
- en: Your card update: your contribution card for the celebration of {{1}} has been sent by {{2}}. View it here: {{3}} Thank you.

**memories** (ADR 050): {{1}} hosts, {{2}} link

- sw: Taarifa ya kadi yako: picha za sherehe ya {{1}} uliyoalikwa zimewekwa. Ziangalie hapa: {{2}} Asante.
- en: Your card update: photos from the celebration of {{1}} you were invited to have been posted. View them here: {{2}} Thank you.

**otp**: {{1}} 6-digit code. Authentication templates use Meta's fixed wording ("{{1}} is your
verification code", security note, "expires in 5 minutes" to match `CODE_TTL_MS`) and a copy-code
button. The provider retries with the button parameter automatically.

Wording choices: "sherehe/celebration", not "harusi/wedding", because the same templates serve
send-offs, kitchen parties, birthdays and the rest. The pledge template says "view your card", never
"pay here": KadiSasa does not collect guests' contributions. No variable starts or ends a body and
numbering runs in order, which Meta requires.

## Submitting

1. In Meta Business Manager, note the WhatsApp Business Account id (WABA id) and, for image headers,
   the Meta app id. Use the system-user token (`WHATSAPP_TOKEN`) with `whatsapp_business_management`.
2. Preview, then submit:

   ```powershell
   $env:WHATSAPP_TOKEN = '<token>'
   .\infra\ops\whatsapp-templates.ps1 -WabaId <waba id>
   .\infra\ops\whatsapp-templates.ps1 -WabaId <waba id> -Apply -ImageHeader -AppId <app id> -SampleImage .\sample-card.png
   ```

   `-ImageHeader` uploads the sample card so reviewers see it, and adds an IMAGE header to invite,
   reminder and contribution. Leave it off for text-only templates.

3. Check review: `.\infra\ops\whatsapp-templates.ps1 -WabaId <waba id> -Status`.
4. Once approved, set the env vars from the table (Coolify), plus `WHATSAPP_TEMPLATE_IMAGE_HEADER=1`
   only if you submitted with `-ImageHeader`. The flag must match: a template approved with a header
   rejects a message sent without one.
5. In Ops → Messaging settings, save the **App Secret** and **Verify token**, then subscribe the
   webhook (`/v1/webhooks/whatsapp-cloud`, field `messages`) in the Meta app dashboard. The API
   refuses the subscribe handshake until the App Secret is saved: without it every signed delivery
   report is rejected, so a card Meta drops stays "sent" with no reason and no prompt SMS fallback.
6. **Test connection** reads Meta's `health_status` for the number. `BLOCKED` lists what stops every
   send (display name not approved, business not verified, no payment method, ...); fix those in
   WhatsApp Manager. "VERIFIED" on its own only means the number is registered.
7. Send a test from Ops → Messaging settings. A failure names the Meta code and what it means, for
   example `code 131037 (sender display name not approved by Meta)` or
   `code 131030 (recipient not on the test number allowed list)`.

## Review risks

- Meta may recategorise invitations as **Marketing** (higher price, and guests can opt out). The
  wording is transactional on purpose; if Meta changes the category, the template still works.
- A rejected template can be edited and resubmitted under the same name; a deleted name cannot be
  reused for 30 days.
- Tanzanian invite/reminder take two host names. A single-host event sends "—" in place of the second
  name. Moving Tanzania to the one `hosts` field (like Kenya) would fix this but needs a code change.
- Have native speakers (Tanzanian and Kenyan Swahili) read the wording before submitting.
