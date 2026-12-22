# Sign-in code motion (web and phone app): design

- Status: proposed
- Date: 2026-12-20
- Scope: the phone code step of sign-in, on web (`/login/otp`) and in the app (`(auth)/otp`);
  brand red accents on every web sign-in step
- Preview: `2026-12-20-otp-motion-preview.html` (open in a browser)

## 1. Goal

Make the code step feel finished and make its state obvious: waiting for a code, checking it,
rejected, accepted. Both clients play the same sequence. Today web has six animated boxes; the app
has one plain text field.

All web sign-in steps (phone, code, staff second factor, name) use brand red for buttons, links and
active boxes instead of indigo. The navy side panel stays.

Out of scope: motion on the staff second-factor, name and phone-number steps, the API, the old round
logo (`logo.svg` and the website icon), and any change to how codes are sent or verified. No new dependencies.

## 2. Sequence

| Phase    | Starts when                                  | What is seen                                                                                 | Duration                                           |
| -------- | -------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Enter    | The screen opens                             | Six boxes deal out from the centre of the row                                                | 500 ms in total; typing works from the first frame |
| Idle     | Boxes are in place                           | Current box outlined with a caret; typed digits pop in                                       | 180 ms per digit                                   |
| Checking | The sixth digit is in and the request starts | Boxes fade into petals, curl into a ring and spin                                            | 420 ms, then spins until the reply                 |
| Rejected | The request fails for any reason             | Petals return to empty red boxes, row shakes, focus goes to box 1                            | 460 ms, then a 300 ms shake                        |
| Accepted | The session is returned                      | Petals close into the red KadiSasa hexagon and a white tick appears; the heading turns green | 420 ms, then 200 ms                                |

- A reply is never held back for the animation. If it lands while the boxes are still curling, the
  next phase starts from the current position.
- On acceptance, navigation starts at once and the badge shows while the next screen loads. The
  existing 600 ms pause on web before the name and second-factor steps stays.
- Errors keep their current wording (wrong code, expired, too many tries, offline). On a lockout
  the boxes return but stay disabled.
- After a rejection the message stays until the next digit is typed. Digits clear as soon as the
  reply arrives, on both clients. Web already does this; the app does not.

## 3. Units

### `packages/ui-tokens/src/otp-motion.ts` (exported as `@harusi/ui-tokens/otp-motion`)

Pure numbers and functions, with no React or DOM: phase durations, stagger, petal colours, and
`rowPosition(i, size)`, `ringPosition(i, size)` and `badgePosition(i, size)`, each returning
`{ x, y, rotate, scale }`. Petal rotation is kept within ±90° so no petal unwinds a full turn.

### Web: `apps/web/src/components/ui/otp-flower.tsx`

A decorative, `aria-hidden` overlay taking `status` and the row size. `OtpField` gains an opt-in
`flower` prop; only the phone code step sets it, so the staff step looks as it does now. Motion is
CSS in `globals.css`. The round message
icon above the heading in `login.tsx` is removed.

### App: `apps/mobile/src/ui/otp-field.tsx`

A new `OtpField` with the same states as web. One transparent `TextInput` covers the six drawn
boxes, which keeps SMS autofill, paste and the number pad on one native field. Motion uses React
Native's built-in `Animated` with the native driver; the hexagon and tick use the installed
`react-native-svg`. `expo-haptics` gives a success or error vibration. `otp.tsx` keeps its sign-in
logic and passes a `status`.

## 4. Constraints

- Animate transform and opacity only. Petals are a second layer that cross-fades with the boxes;
  sizes and corner radii are not animated.
- The ring uses space reserved below the boxes. The resend line fades out while checking and cannot
  be pressed, so nothing on the page moves.
- The row fits a 320 px wide screen.
- KadiSasa branding: six petals, one per digit, close into the six-sided logo badge. Petals, badge
  and the active box use the theme's `primary` (`#C81018` on web, `#ED1C24` in the app), so a saved
  brand theme still applies. The app keeps its dark background.
- Brand red is close to the error red, so a rejection is never shown by colour alone: it always has
  the box shape, the shake and the written message.

## 5. Accessibility

- With reduced motion on, there is no deal-out, ring, spin or shake: boxes stay put, the
  status text shows, and a tick appears on acceptance. Web uses `prefers-reduced-motion`; the app
  uses `AccessibilityInfo`.
- Web keeps its labelled boxes, `role="status"` line and `role="alert"` error. The app field has
  the label "Confirmation code" and announces checking, rejected and accepted.
- Existing Swahili and English strings are reused wherever they exist.

## 6. Decision record

`docs/spec/ui.md` §17.13 caps motion at 150–200 ms. ADR 065 records this step as the one
exception, because the motion covers a real wait, and §17.13 links to it.

## 7. Testing

- Unit: positions stay inside the row and reserved area at 320 px; rotation stays within ±90°.
- App: typing, pasting and autofill each submit once; a rejection clears the digits.
- Web: existing sign-in end-to-end tests pass unchanged; Storybook gains checking, rejected and
  accepted stories with the flower.
- By eye: both clients, both languages, 320 px width, reduced motion, and replies that are instant,
  slow and failed. The app also needs a check on a real low-end Android phone for smoothness and
  SMS autofill.

## 8. Done when

Both clients play the sequence above, sign-in behaviour is otherwise unchanged, the checks in §7
pass, and the CI build is green.
