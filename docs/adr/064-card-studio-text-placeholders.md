# 064 — Every Card Studio text element can be reworded, with placeholders

Date: 2026-12-02 · Status: accepted

## Context

In the Card Studio only the title, message, footer and free-text elements took typed words, and only in the
console's language. Names, eyebrow, guest, date, venue, dress code and sender always printed the event's own
details in a fixed form ("Mavazi: …", "Kutoka: … · …"), so organisers could move and style them but not
reword them. WhatsApp and SMS templates already had named placeholders (`{guest}`, `{firstName}`, `{date}`,
Swahili aliases like `{jina}`), but card text did not use them.

## Decision

- **Every element that prints text can be worded** (`EDITABLE_TEXT_TYPES` in
  `apps/web/src/lib/card-image/custom-layout.ts`). An empty box means automatic: the element prints what it
  printed before, so existing designs are unchanged.
- **Typed words may use placeholders**, filled per guest when the card is drawn: `{guest}`, `{firstName}`,
  `{lastName}`, `{hosts}`, `{hostA}`, `{hostB}`, `{kind}`, `{date}`, `{time}`, `{venue}`, `{dress}`,
  `{sender}`, `{phone}`, `{code}` (`CARD_TEXT_VARS` in `packages/schemas/src/card-content.ts`) and their
  Swahili aliases. Filling uses the same `renderTemplate` as messages. No `{link}`: the card is what the link
  opens.
- **Placeholders over frozen text.** We did not prefill boxes with today's wording: a frozen "Harusi ya Asha"
  would stop following edits to the event's kind, names or date, and would freeze one language.
- **One function decides an element's words** (`elementText`), used by both the studio canvas and the
  server-drawn card image, so the preview matches what guests receive. The studio builds its sample values in
  `card-studio/text-context.ts` with the card image's date and time formatting.
- **Per language.** Element text is stored per language (`content.sw` / `content.en`, as before). The studio
  gets a "Card in: Kiswahili | English" switch that sets both the canvas and the language being written; a
  language without its own text falls back to the other one (unchanged rule).
- An unknown placeholder prints blank and the editor warns about it. Typed line breaks are kept
  (`white-space: pre-line`).

## Consequences

- No schema or migration change: `CustomElement.content` already held `{ sw, en }` text up to 600 characters.
- Card-level title/message/footer from the cards page still fill only `{hosts}`, `{guest}` and `{kind}`;
  widening them is a separate change.
