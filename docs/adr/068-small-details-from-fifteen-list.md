# ADR 068: Small details from the "15 details" list

Date: 2027-01-02
Status: Accepted

## Context

A reel listed 15 small interface details: loading button, swipe to delete, undo bar, slide to pay,
sliding tabs, password strength, shrinking header, soft photo loading, copy button, drag to reorder,
dark mode switch, star rating, pull to refresh, step progress and hold to delete.

## Decision

Already in place: loading button (`Button loading`), swipe to delete (`ListRow` swipe actions),
undo bar (toasts with an action), sliding tabs (`useGlide`, ADR 067), shrinking header (ADR 067).

Added, all 150-200 ms ease-out and off under reduced motion:

| Detail             | Where                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Copy button        | `useCopied`: the icon turns into a tick on the gate link and PIN, a guest's card number and card link, and the payment reference |
| Soft photo loading | `FadeImage`: Kumbukumbu photos in the console and the home page gallery fade in once loaded                                      |
| Step progress      | The new-event steps fill from the left instead of switching colour                                                               |

Not added: slide to pay (paying is a mobile-money prompt; a plain button is clearer), password
strength (sign-in uses phone codes, no passwords), drag to reorder (no list people order by hand),
dark mode switch (no dark theme on the site), star rating (nothing is rated), pull to refresh (the
gate list syncs by itself) and hold to delete (hard for older guests and keyboard users; deletes
already have an undo bar).
