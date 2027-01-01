# 067 — Marketing site: colour only on what you can press, and six small motions

Date: 2027-01-01 · Status: proposed

## Context

Two website ideas were brought in from short videos:

1. **Colour for clicks.** Apple's product pages keep almost everything black, white or grey, so the
   only colour left on screen is on things you can press. The eye goes straight to the button.
   The marketing site did the opposite: indigo eyebrows, indigo check icons, gradient headline words,
   a rainbow hero band, a pulsing green dot, five different colours on the event chips and lime
   highlights on the dark bands, all next to indigo buttons. DESIGN.md already states this rule for
   the console ("The One Ink of Action Rule"); the public site had drifted from it.
2. **Ten named transitions** that make a site feel finished (growing card, shrinking headline, drawn
   underline, button to tick, gallery stretch, soft shake, tab glide, grey shapes, page slide,
   curtain).

## Decision

**Colour.** On the public site (`.ks` pages: home, landing pages, About), indigo (`#5469d4`, and the
indigo-to-blue primary button) is kept for links, buttons, hover and focus states and the selected
tab or option. Everything else becomes ink (`#0a2640`), grey (`#494d59`, `#94a3b8`) or white on the
dark bands: eyebrows, section labels, decorative icons and check marks, headline accent words,
mock-up progress bars, the hero band (`.qw-hero-trapezoid`, now a still grey), the status dot
(`.qw-ripple-dot`, now a still grey dot with no pulse) and card hover borders (`.qw-card`). Status
colours (green admitted, amber, red) stay, because they carry meaning. The guest card, QR and console
are not touched.

**Motion.** Six of the ten fit the design rules (150–200 ms, ease-out, no looping, off under
`prefers-reduced-motion` through the global rule):

| Motion           | Where                                                                         |
| ---------------- | ----------------------------------------------------------------------------- |
| Shrinking header | Site nav tucks up and slims down after 24 px of scroll                        |
| Drawn underline  | `.ks-draw-line` on "Learn more", guide cards, About links and footer links    |
| Button to tick   | Demo card Download and the share sheet's Copy: the icon turns into a tick     |
| Soft shake       | Any `TextField` shakes once when it gets a new error (e.g. a wrong card code) |
| Tab glide        | `useGlide` on the "Four planes" and "Every occasion" tab rows                 |
| Grey shapes      | Already in place (`Skeleton`), no change                                      |

Not done: growing card, gallery stretch, page slide and curtain. They are ornamental motion, which
DESIGN.md rules out, and page-to-page transitions do not apply to Next.js client navigation without
extra work for little gain.

## Consequences

- The primary button and text links are now the only saturated colour on most screens.
- `TextField` errors now shake once everywhere, including the console; the same error shown twice
  does not shake again.
