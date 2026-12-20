# 065 — Sign-in code motion may run longer than 200 ms

Date: 2026-12-20 · Status: accepted

## Context

§17.13 caps motion at 150–200 ms. Checking a sign-in code is a real wait on the network, and the app
showed only a plain text field.

## Decision

- While a code is checked, its six boxes curl into six spinning petals. An accepted code closes them
  into the six-sided KadiSasa badge; a rejected one brings back empty red boxes.
- The motion covers the wait and never adds to it: replies are handled at once, and navigation does
  not wait for the badge.
- Positions and timings are shared in `@harusi/ui-tokens/otp-motion`. No animation library is added.
- With reduced motion on, the boxes stay put and only the badge appears.
- The brand red is close to the error red, so a rejection always has boxes and a written message.
- Web sign-in uses KadiSasa red by default instead of indigo. A theme saved in /ops still wins.

## Consequences

This is the only exception to §17.13. The staff second-factor step keeps the plain boxes.
