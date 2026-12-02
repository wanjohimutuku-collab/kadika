# Kadi Sasa: Prompt Pack for Marketing Changes

Prepared November 26, 2026. Copy-paste prompts for Claude Code (or any coding/content agent) to implement the marketing plan on kadisasa.com.

## How to use this document

Paste the **Context block** at the start of every session, then paste one prompt at a time. Each prompt is self-contained and ends with a review step so a human approves before anything ships. Run them in the order given: prompts 1 to 3 are fixes that should land before any traffic is bought.

Two rules apply to every prompt: the agent must not invent facts about Kadi Sasa or competitors, and anything it cannot verify goes into a list for a human to confirm.

## Context block (paste first, every session)

```
You are working on kadisasa.com, Kadi Sasa: a digital invitation and event check-in platform for Tanzania, with Kenya and Uganda versions. Core features: personalised QR cards sent by WhatsApp, SMS or printed PDF; RSVP and headcount tracking; a michango (pledge and contribution) ledger where guests pay hosts directly by M-Pesa, Mixx by Yas, Airtel Money or HaloPesa and Kadi Sasa takes 0% of contributions; an offline-first Android gate app with duplicate protection; a private guest photo gallery (Kumbukumbu). Pricing today: 5 free cards, then TZS 2,400 per card (1-99), 2,200 (100-499), 1,950 (500+). Locales: /sw (Tanzania Kiswahili), / (Tanzania English), /ke, /ug.

Positioning: the invitation service committees can trust. Every guest gets in, even without a smartphone or signal, and the money goes straight to the hosts.

Audience: wedding, send-off, kitchen party, nikah and church committees (kamati), couples and families; corporate organisers as a secondary segment.

Rules:
1. Never invent statistics, testimonials, customer names, awards or competitor claims. If a fact is not in the codebase or in this brief, add it to a NEEDS-HUMAN-CONFIRMATION list in your final message.
2. Do not make negative claims about named competitors. Compare on categories of features and cost only.
3. Swahili copy must be natural Tanzanian Kiswahili, not literal translation. Flag any line a native reviewer should check.
4. Keep the existing design system, components and URL structure unless a prompt says otherwise. Do not change prices.
5. Work on a branch. Summarise every file changed. Do not deploy.
```

## Prompt 1: Fix the brand name

Problem: some homepage headings say "Kadika" (for example "Why Kadika" and "Where Kadika Stands Out") while the rest of the site says "Kadi Sasa". This splits the brand for search engines and AI assistants.

```
Search the entire repository (templates, components, translations, metadata, JSON-LD, alt text, email and SMS templates, app store copy, README) for "Kadika" in any capitalisation, and for any other variant of the brand name. Replace every instance with "Kadi Sasa" (two words, both capitalised) unless it is a code identifier or URL that must not change. Check Swahili and English files separately. Also check that the page <title>, og:site_name, twitter tags and the logo alt text all use "Kadi Sasa". List every change and every place you left a variant on purpose, with the reason.
```

Review: search the live site for "Kadika" after deploy; it should return nothing.

## Prompt 2: Reposition the homepage hero

Problem: the English homepage leads with "from weddings to corporate galas", while the strongest proof and the biggest market are Tanzanian social events. Corporate stays, but second.

```
Rewrite the hero section and the "Built for every occasion" tab order on the Tanzania English homepage (/) and the Kiswahili homepage (/sw).

Goals:
- Headline and subheadline lead with committees and families: every guest gets in, even without a smartphone or signal, and contributions go straight to the hosts.
- Keep the three proof points: WhatsApp/SMS/paper delivery, offline QR gate, 0% commission on michango.
- Reorder the occasion tabs so Weddings & Traditional is first and Corporate & Business is last. Keep all content.
- Keep the primary button "Start free" and the "I have a card number" link.
- Provide 3 headline options for each language and implement option 1. Put the other options in a comment or in your final message.
- Keep headline under 12 words and subheadline under 30 words.

Do not change pricing or any claim about features that is not already on the site.
```

Review: a native Swahili speaker reads /sw before merge. Set up an A/B test against the old hero if your tooling allows it.

## Prompt 3: Audit language targeting (hreflang and Swahili SEO)

```
Audit the multilingual and multi-country setup of kadisasa.com and fix what is wrong.

Check and report on:
1. hreflang tags for /, /sw, /ke, /ug, including x-default and reciprocal links. Use sw-TZ, en-TZ, en-KE, en-UG.
2. Canonical tags on every locale and guide page (each page canonical to itself, no cross-locale canonicals).
3. Whether every English guide and service page has a Swahili equivalent. Produce a table of English URL, Swahili URL (or MISSING), and whether the two link to each other.
4. XML sitemap: includes all locales, correct lastmod, no redirects or noindex pages.
5. Title tags and meta descriptions: unique per page, under 60 and 155 characters, include the primary Swahili or English search term for that page.
6. Internal links: every service page links to pricing, the safety page and the relevant guide.

Implement the fixes that are safe (tags, sitemap, metadata). For anything that needs a content decision, list it. Output the final MISSING-Swahili-pages table at the end.
```

## Prompt 4: Structured data for search and AI answers

```
Add JSON-LD structured data to kadisasa.com, generated from the same source of truth as the visible page content so they cannot drift apart.

- Sitewide: Organization (name "Kadi Sasa", url, logo, sameAs for official social profiles that exist in the codebase; omit any you cannot confirm).
- Homepage and /bei: SoftwareApplication or Service with Offer entries for the three price tiers in TZS (1-99, 100-499, 500+), plus the 5 free cards.
- /faq and the homepage FAQ: FAQPage with the exact visible questions and answers. Do not add questions that are not visible on the page.
- Guide pages: Article with datePublished and dateModified from the CMS or git history.
- Add BreadcrumbList on all pages that have breadcrumbs.

Validate every template with a schema validator, fix errors, and list any field you left empty because the data does not exist.
```

## Prompt 5: Swahili answer-first pages

Problem: people search in Swahili, and AI assistants cite pages that answer the question directly in the first lines. Build these four pages first, then repeat the pattern.

```
Create four new Kiswahili pages on kadisasa.com, using our existing page templates and design system. Each page must:
- Open with a 2 to 3 sentence direct answer to the search question, before any headings.
- Use H2 headings written as questions people actually ask.
- Include a short numbered how-to, a FAQ block (4 to 6 questions), and one clear call to action to start with 5 free cards.
- Link to the relevant service page, the pricing page, and the "Is it safe?" page.
- Be 600 to 900 words, plain Kiswahili, no filler.
- Include the SEO title, meta description and slug in your final message.

Pages:
1. "Kadi za harusi online Tanzania: jinsi ya kutuma kwa WhatsApp na SMS" (slug: kadi-za-harusi-online)
2. "Michango ya harusi: jinsi ya kufuatilia ahadi na malipo" (slug: michango-ya-harusi)
3. "Kadi ya send-off na kitchen party mtandaoni" (slug: kadi-ya-send-off-kitchen-party)
4. "Mwaliko kwa wazazi wasio na smartphone: SMS na kadi ya karatasi" (slug: mwaliko-bila-smartphone)

Only describe features that exist on the site today. Flag any sentence a native Swahili reviewer should check. Do not publish; open a pull request.
```

## Prompt 6: Honest comparison and choosing guides

```
Create two pages in English and Kiswahili:

1. "Kadi Sasa vs paper cards vs generic design tools": compare cost, speed of changing details, reaching elders, tracking RSVPs, and gate control. Use only categories, not named competitors.
2. "What an invitation service really costs": explain total cost, including per-card price, SMS reminders, the cost of a gate that fails when the network drops, and who takes a share of contributions. State our prices exactly as on /bei, and state that we take 0% of contributions.

Tone: factual, helpful, no hype. Include a comparison table, a short FAQ and a call to action. Mark every factual claim about other types of services with [VERIFY] if it is not provable from our own product.
```

Review: a human removes or confirms every \[VERIFY\] before publishing. Competitor pricing seen in public listings (for example a Tanzanian competitor advertising from TZS 1,300 per card) should only be cited if you have checked it yourself.

## Prompt 7: Kenya pages

```
Audit /ke and propose then build Kenya-specific content. Do not copy Tanzania pages with swapped words.

Step 1: list what on /ke is still Tanzania-specific (words, payment methods, wedding terms, phone number formats, currency, example names and venues).
Step 2: replace them with Kenyan equivalents: KES pricing if the business has set it (otherwise ask and stop), M-Pesa paybill/till wording, Kenyan examples (Nairobi, Mombasa, Kisumu, Nakuru venues), and Kenyan event terms such as harambee, ruracio, and church fundraisers where they apply to the product.
Step 3: draft two new English pages: "Digital wedding invitations in Kenya (WhatsApp, SMS and QR)" and "Ruracio and harambee invitations and contribution tracking".

Put every Kenyan cultural or payment claim in a NEEDS-HUMAN-CONFIRMATION list for someone who lives in Kenya to check.
```

## Prompt 8: Referral loop on guest cards

Idea: every event reaches hundreds of potential future hosts, so the guest card is the best ad you own.

```
Add a discreet referral line to the bottom of every guest card page and the post-RSVP confirmation screen: "Imetengenezwa na Kadi Sasa. Tengeneza kadi yako" (and English "Made with Kadi Sasa. Create your card") linking to the signup page with UTM parameters (utm_source=guest_card, utm_medium=referral, utm_campaign=<event_kind>) and a referral code tied to the host account.

Requirements:
- It must not look like an ad or distract from the invitation; test it on mobile at 360px width.
- Hosts can turn it off in event settings (default on).
- Do not show it on corporate events unless the organiser opts in.
- When a new account signs up with a referral code and sends at least 20 paid cards, credit the referring host with free cards. Propose the exact reward and make it a config value; do not hard-code it.
- Never expose guest personal data in the link.

Describe the data model changes and migration. Open a pull request with tests.
```

## Prompt 9: Analytics events

```
Implement or verify analytics events for the growth funnel, respecting our cookie consent. Events: signup_started, signup_completed, event_created (with event_kind and country), guests_added (count bucket), cards_sent (channel: whatsapp, sms, pdf), first_payment, gate_app_installed, gate_scan_session_started, michango_enabled, referral_link_clicked, referral_signup.

Attribute every signup to a source using UTM parameters, referrer, and referral code, and store it on the account. Build a simple internal report (SQL or a dashboard spec) showing, by week and by country: signups, events created, events that reached payment, and signups by source. Do not collect any guest personal data in analytics.
```

## Prompt 10: Content engine (social and WhatsApp)

```
Create a 4-week content calendar for TikTok, Instagram Reels, WhatsApp Status and a WhatsApp Channel, in Kiswahili first with short English captions for Kenya.

For each of 20 posts give: date, platform, hook (first 2 seconds), 20 to 40 second script, on-screen text, call to action, and the product feature shown. Themes: the gate works with no signal; "Bibi gets an SMS" (no smartphone needed); the treasurer's michango report; the "Already admitted" screen stopping a copied QR; how to tell a genuine digital invitation from a scam; committee checklists.

Use only product features that exist. No fake testimonials; where a real customer story would help, write [CUSTOMER STORY NEEDED] and describe what to ask for. Also write 10 reusable WhatsApp message templates a host can send with their card, in a respectful tone for elders.
```

## Prompt 11: Vendor and committee outreach

```
Write outreach kits for these partners, each with a first message (WhatsApp, under 70 words), a follow-up after 3 days, a one-page offer, and 5 likely objections with answers: wedding decorators, MCs, venue managers, photographers, kitchen party planners, church and mosque event coordinators.

The offer for partners is a referral reward (free cards per booked event) described as a placeholder the business will fix. Lead with trust: no PIN or password requests, committee phone number on every card, 0% commission on michango. Keep the tone respectful and local; Kiswahili first, English second. Add a tracking sheet template (partner, contact date, status, events referred).
```

## Prompt 12: Small paid test

```
Design a 4-week paid test for Meta (click-to-WhatsApp) and TikTok targeting Dar es Salaam, Arusha, Mwanza and Nairobi. Offer: 5 free cards. Produce: 3 audiences, 6 ad creatives (copy, image or video brief) in Kiswahili and English, the landing page or WhatsApp opening message for each, the conversion event to optimise for, and decision rules (for example, pause an ad set after a stated spend with no events created; scale one that beats the target cost per event created). Leave the daily budget and the target cost per event as values for the business to fill in. Do not launch anything.
```

## Suggested order of work

1. Week 1: Prompts 1, 2, 3 (brand fix, hero, language audit).
2. Weeks 1 to 2: Prompts 4 and 9 (structured data, analytics) so everything after is measured.
3. Weeks 2 to 4: Prompts 5, 6 and 8 (Swahili pages, comparison pages, referral loop).
4. Weeks 3 to 6: Prompts 10 and 11 (content and outreach), then Prompt 7 (Kenya).
5. From week 4: Prompt 12 once analytics are live and the landing pages are fixed.

## Human review checklist

- A native Kiswahili reader approves every Swahili line before it goes live.
- Someone based in Kenya approves all Kenya content and any KES pricing.
- Every \[VERIFY\], \[CUSTOMER STORY NEEDED\] and NEEDS-HUMAN-CONFIRMATION item is cleared.
- Prices on the page, in schema and in ads all match /bei.
- No competitor is named in a negative claim.
- Analytics and referral features are checked against the privacy policy and cookie page, and guest data is never exposed.
