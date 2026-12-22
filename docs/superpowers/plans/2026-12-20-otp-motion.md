# Sign-in Code Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Six code boxes curl into six spinning brand-red petals while a sign-in code is checked, then close into the KadiSasa hexagon or return as red boxes, on web and in the app; all web sign-in steps use brand red.

**Architecture:** Geometry and timings live in one pure module in `@harusi/ui-tokens`. Web draws a decorative overlay with CSS transitions inside the existing `OtpField`; the app gets a new `OtpField` using React Native `Animated`. Sign-in logic stays where it is and only passes a status.

**Tech Stack:** TypeScript strict, Next.js 15, React 19, Tailwind 4, Expo 53 / React Native 0.79, react-native-svg, expo-haptics, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-20-otp-motion-design.md`

## Global Constraints

- No new dependencies.
- Animate transform and opacity only (the tick's stroke on web is the one exception).
- A server reply is never delayed for the animation; navigation on success starts at once.
- Petals, badge and active box use the theme `primary`: `#C81018` default on web, `#ED1C24` in the app.
- The staff second-factor step gets the red accent but not the petals.
- The row must fit a 320 px wide screen.
- Reduced motion: no deal-out, ring, spin or shake.
- Reuse existing strings; Swahili and English only through `@harusi/i18n`.
- Never log codes or full phone numbers.
- Run all commands from the worktree root `C:\Users\yusuf\Documents\github\kadika\.claude\worktrees\otp-motion`, in PowerShell. `pnpm` is not on PATH; first run in each shell:

```powershell
function pnpm { & "C:\Program Files\nodejs\corepack.cmd" pnpm @args }
```

- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## File Structure

| File                                                           | Responsibility                          |
| -------------------------------------------------------------- | --------------------------------------- |
| `packages/ui-tokens/src/otp-motion.ts` (new)                   | Durations and petal positions           |
| `packages/ui-tokens/src/otp-motion.test.ts` (new)              | Its tests                               |
| `apps/web/src/components/ui/otp-flower.tsx` (new)              | Web petals, hexagon, tick               |
| `apps/web/src/components/ui/form.tsx`                          | `OtpField` gains `flower`               |
| `apps/web/src/components/public/login.tsx`, `auth-shell.tsx`   | Red accents; turns the flower on        |
| `apps/web/e2e/login-otp.spec.ts` (new)                         | Code step behaviour                     |
| `apps/mobile/src/lib/otp-code.ts` (new)                        | Pull a code out of typed or pasted text |
| `apps/mobile/src/ui/otp-field.tsx` (new)                       | App boxes, petals, haptics              |
| `apps/mobile/app/(auth)/otp.tsx`                               | Uses the new field                      |
| `docs/adr/065-sign-in-code-motion.md` (new), `docs/spec/ui.md` | Motion exception                        |

---

### Task 1: Shared motion module

**Files:**

- Create: `packages/ui-tokens/src/otp-motion.ts`
- Test: `packages/ui-tokens/src/otp-motion.test.ts`
- Modify: `packages/ui-tokens/package.json` (exports)

**Interfaces:**

- Produces: `OTP_CELLS: 6`, `PETAL: {width, height}`, `RING_DROP: number`, `otpMotion` (durations in ms), `Pose = {x, y, rotate}`, `rowX(i, width, gap): number`, `ringPose(i, radius): Pose`, `badgePose(i, radius): Pose`, `settleAngle(deg): number`. `x`/`y` are px from the row centre, with y down.

- [ ] **Step 1: Install**

Run: `pnpm install --frozen-lockfile`
Expected: finishes without lockfile changes.

- [ ] **Step 2: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { badgePose, OTP_CELLS, PETAL, RING_DROP, ringPose, rowX, settleAngle } from './otp-motion';

const cells = Array.from({ length: OTP_CELLS }, (_, i) => i);

describe('otp motion', () => {
  it('places the six row centres evenly around the middle', () => {
    // 6 boxes of 40 with 8 gaps = 280 wide; neighbours are 48 apart.
    expect(cells.map((i) => rowX(i, 280, 8))).toEqual([-120, -72, -24, 24, 72, 120]);
  });

  it('keeps the ring within a 280 px row and 140 px below its centre', () => {
    for (const i of cells) {
      const p = ringPose(i, 52);
      const reach = PETAL.height / 2;
      expect(Math.abs(p.x) + reach).toBeLessThanOrEqual(140);
      expect(p.y + reach).toBeLessThanOrEqual(140);
    }
  });

  it('never turns a petal more than a quarter turn', () => {
    for (const i of cells) expect(Math.abs(ringPose(i, 52).rotate)).toBeLessThanOrEqual(90);
  });

  it('closes the badge around the same centre as the ring', () => {
    const mid = (k: 'x' | 'y') => cells.reduce((s, i) => s + badgePose(i, 52)[k], 0) / OTP_CELLS;
    expect(mid('x')).toBeCloseTo(0);
    expect(mid('y')).toBeCloseTo(RING_DROP);
  });

  it('settles a spin to the nearest matching sixth of a turn', () => {
    // The ring looks the same every 60°, so it only ever has to ease back by 30° or less.
    expect(settleAngle(0)).toBe(0);
    expect(settleAngle(70)).toBe(10);
    expect(settleAngle(50)).toBe(-10);
    expect(settleAngle(359)).toBe(-1);
    expect(settleAngle(-70)).toBe(-10);
  });
});
```

- [ ] **Step 3: Run it and see it fail**

Run: `pnpm --filter @harusi/ui-tokens test`
Expected: FAIL, cannot resolve `./otp-motion`.

- [ ] **Step 4: Implement**

```ts
/**
 * Sign-in code motion (ADR 065), shared by web and the app: six code boxes curl into a ring of six
 * petals while the code is checked, then close into the six-sided KadiSasa badge. Positions are px
 * from the centre of the row of boxes, y down.
 */
export const OTP_CELLS = 6;
export const PETAL = { width: 28, height: 42 } as const;
/** How far the ring's centre sits below the row's centre. */
export const RING_DROP = 62;

export const otpMotion = {
  dealMs: 320,
  curlMs: 420,
  uncurlMs: 460,
  closeMs: 420,
  tickMs: 200,
  shakeMs: 300,
  /** One full turn. */
  spinMs: 2200,
  staggerMs: 30,
} as const;

export interface Pose {
  x: number;
  y: number;
  rotate: number;
}

/** Centre of box `i` in a row `width` wide with `gap` between boxes. */
export function rowX(i: number, width: number, gap: number): number {
  return ((i - (OTP_CELLS - 1) / 2) * (width + gap)) / OTP_CELLS;
}

export function ringPose(i: number, radius: number): Pose {
  const turn = (i * 360) / OTP_CELLS;
  const a = ((turn - 90) * Math.PI) / 180;
  // A petal looks the same upside down, so it never needs more than a quarter turn.
  const half = turn % 180;
  return {
    x: Math.cos(a) * radius,
    y: RING_DROP + Math.sin(a) * radius,
    rotate: half > 90 ? half - 180 : half,
  };
}

/** Petals pulled in so they fill the hexagon behind them. */
export function badgePose(i: number, radius: number): Pose {
  return ringPose(i, radius / 2);
}

/** The equivalent angle within ±30°: six equal petals repeat every 60°. */
export function settleAngle(deg: number): number {
  const step = 360 / OTP_CELLS;
  const r = ((deg % step) + step) % step;
  return r > step / 2 ? r - step : r;
}
```

In `packages/ui-tokens/package.json`, add to `exports` after `"./contrast"`:

```json
    "./otp-motion": "./src/otp-motion.ts",
```

- [ ] **Step 5: Run the tests**

Run: `pnpm --filter @harusi/ui-tokens test; pnpm --filter @harusi/ui-tokens typecheck`
Expected: PASS, no type errors.

- [ ] **Step 6: Commit**

```powershell
git add packages/ui-tokens
git commit -m "feat(ui-tokens): add shared sign-in code motion" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Brand red on every web sign-in step

**Files:**

- Modify: `apps/web/src/components/public/auth-shell.tsx:10-18`
- Modify: `apps/web/src/components/public/login.tsx` (14 places)

**Interfaces:**

- Produces: inside `AuthShell`, Tailwind `primary` is `--brand-primary` or `#C81018`. Task 3 relies on it.

- [ ] **Step 1: Change the default accent**

In `auth-shell.tsx` replace the comment and constant:

```tsx
/**
 * Sign-in is the business's own door, so it takes the theme colours saved in /ops → Settings →
 * Branding (ADR 036) when there are any, and KadiSasa red otherwise.
 */
const BRAND_SCOPE = {
  '--hp-primary': 'var(--brand-primary, #C81018)',
  '--hp-on-primary': 'var(--brand-on-primary, #ffffff)',
} as CSSProperties;
```

- [ ] **Step 2: Replace the fixed indigo in `login.tsx`**

`Button` is already `bg-primary text-on-primary`; `qw-btn-primary` was painting an indigo gradient over it. Other pages use that class, so do not edit the class itself.

```powershell
$f = "$PWD/apps/web/src/components/public/login.tsx"
$s = [IO.File]::ReadAllText($f)
$s = $s.Replace('qw-btn-primary rounded-full! border-0!', 'rounded-full!')
$s = $s.Replace('border-[#5469d4] bg-[#eef2ff] text-[#3b4cc0]', 'border-primary bg-primary/5 text-primary')
$s = $s.Replace('bg-[#eef2ff]', 'bg-primary/8').Replace('border-[#5469d4]/40', 'border-primary/40').Replace('text-[#5469d4]', 'text-primary')
[IO.File]::WriteAllText($f, $s)
```

- [ ] **Step 3: Check nothing indigo is left**

Run: `Select-String -Path apps/web/src/components/public/login.tsx,apps/web/src/components/public/auth-shell.tsx -Pattern '5469d4|eef2ff|3b4cc0|qw-btn-primary'`
Expected: no output. The `#93c5fd` in the navy panel stays.

- [ ] **Step 4: Typecheck, lint, look**

Run: `pnpm --filter @harusi/web typecheck; pnpm --filter @harusi/web lint`
Expected: clean. Start the web dev server in the Browser pane and check `/login` (both tabs) and `/login/otp`: red buttons, links, icons and active box, readable white button text, navy panel unchanged.

- [ ] **Step 5: Commit**

```powershell
git add apps/web/src/components/public
git commit -m "feat(web): use brand red on every sign-in step" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Web petals and hexagon

**Files:**

- Create: `apps/web/src/components/ui/otp-flower.tsx`
- Modify: `apps/web/src/components/ui/form.tsx` (`OtpField`)
- Modify: `apps/web/app/globals.css` (after `.otp-shake`)
- Modify: `apps/web/src/components/public/login.tsx` (code step)
- Modify: `apps/web/src/components/ui/form.stories.tsx`
- Test: `apps/web/e2e/login-otp.spec.ts`

**Interfaces:**

- Consumes: Task 1 module; `OtpStatus` from `form.tsx`.
- Produces: `OtpFlower({ status, rowRef, reduced })`, `useReducedMotion(): boolean`, and `OtpField` prop `flower?: boolean`.

- [ ] **Step 1: Write the end-to-end test**

The mock repository accepts `123456` and rejects anything else. If `OWNER_PHONE` is not exported from `helpers.ts`, add `export` to its declaration.

```ts
import { expect, test } from '@playwright/test';
import { OWNER_PHONE } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ page, context }) => {
  await context.addCookies([{ name: 'NEXT_LOCALE', value: 'sw', url: 'http://localhost:3100' }]);
  await page.goto('/login');
  await page.getByLabel('Namba ya simu').fill(OWNER_PHONE);
  await page.getByTestId('send-code').click();
  await page.waitForURL(/\/login\/otp/);
});

test('a wrong code gives the boxes back, empty and focused, and a right one signs in', async ({
  page,
}) => {
  const first = page.getByLabel('Tarakimu 1 kati ya 6');
  await expect(page.getByTestId('otp-flower')).toBeAttached();
  await first.fill('111111');
  await expect(page.getByRole('alert').filter({ hasText: 'Namba si sahihi' })).toBeVisible();
  await expect(first).toHaveValue('');
  await expect(first).toBeFocused();
  await expect(page.getByTestId('otp-flower')).toHaveAttribute('data-phase', 'row');
  await first.fill('123456');
  await page.waitForURL(/\/app$/);
});

test('reduced motion keeps the boxes in place and still signs in', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const first = page.getByLabel('Tarakimu 1 kati ya 6');
  await first.fill('111111');
  await expect(page.getByRole('alert').filter({ hasText: 'Namba si sahihi' })).toBeVisible();
  await expect(first).toBeFocused();
  await first.fill('123456');
  await page.waitForURL(/\/app$/);
});
```

- [ ] **Step 2: Create `otp-flower.tsx`**

```tsx
'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import {
  badgePose,
  OTP_CELLS,
  otpMotion,
  PETAL,
  RING_DROP,
  ringPose,
  rowX,
  settleAngle,
} from '@harusi/ui-tokens/otp-motion';
import { cn } from '@/lib/cn';
import type { OtpStatus } from './form';

const RADIUS = 52;

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setReduced(q.matches);
    read();
    q.addEventListener('change', read);
    return () => q.removeEventListener('change', read);
  }, []);
  return reduced;
}

/**
 * The code boxes as six petals (ADR 065): a ring that spins while the code is checked, then the
 * KadiSasa hexagon. Decorative only; OtpField and the page say the same thing in words. Petals move by
 * CSS transition, so a reply that lands mid-curl carries on from wherever they are.
 */
export function OtpFlower({
  status,
  rowRef,
  reduced,
}: {
  status: OtpStatus;
  rowRef: RefObject<HTMLDivElement | null>;
  reduced: boolean;
}) {
  const spinner = useRef<HTMLDivElement>(null);
  const [row, setRow] = useState({ width: 0, height: 0, gap: 0 });
  const phase = status === 'success' ? 'badge' : status === 'busy' && !reduced ? 'ring' : 'row';

  useLayoutEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const measure = () =>
      setRow({
        width: el.offsetWidth,
        height: el.offsetHeight,
        gap: parseFloat(getComputedStyle(el).columnGap) || 0,
      });
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    return () => seen.disconnect();
  }, [rowRef]);

  useEffect(() => {
    const el = spinner.current;
    if (phase !== 'ring' || !el) return;
    const spin = el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
      duration: otpMotion.spinMs,
      iterations: Infinity,
    });
    return () => {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      const from = settleAngle((Math.atan2(m.b, m.a) * 180) / Math.PI);
      spin.cancel();
      el.animate([{ transform: `rotate(${from}deg)` }, { transform: 'rotate(0deg)' }], {
        duration: otpMotion.uncurlMs,
        easing: 'ease-out',
      });
    };
  }, [phase]);

  return (
    <div
      aria-hidden="true"
      data-testid="otp-flower"
      data-phase={phase}
      className="pointer-events-none absolute inset-0 z-10"
    >
      <div
        ref={spinner}
        className="absolute size-0"
        style={{ left: '50%', top: row.height / 2, transformOrigin: `0 ${RING_DROP}px` }}
      >
        {Array.from({ length: OTP_CELLS }, (_, i) => {
          const pose =
            phase === 'ring'
              ? ringPose(i, RADIUS)
              : phase === 'badge'
                ? badgePose(i, RADIUS)
                : { x: rowX(i, row.width, row.gap), y: 0, rotate: 0 };
          return (
            <span
              key={i}
              className="otp-petal absolute rounded-full bg-primary"
              style={{
                width: PETAL.width,
                height: PETAL.height,
                left: -PETAL.width / 2,
                top: -PETAL.height / 2,
                opacity: phase === 'ring' ? 1 : 0,
                transform: `translate(${pose.x}px, ${pose.y}px) rotate(${pose.rotate}deg)`,
                transitionDuration: `${phase === 'row' ? otpMotion.uncurlMs : otpMotion.curlMs}ms, 160ms`,
                transitionDelay:
                  phase === 'ring'
                    ? `${i * otpMotion.staggerMs}ms, 0ms`
                    : `0ms, ${phase === 'row' ? otpMotion.uncurlMs - 160 : otpMotion.closeMs - 200}ms`,
              }}
            />
          );
        })}
      </div>
      <svg
        viewBox="0 0 108 108"
        className={cn(
          'absolute size-[108px] transition-[opacity,scale] duration-300 ease-out',
          phase === 'badge' ? 'scale-100 opacity-100 delay-150' : 'scale-50 opacity-0',
        )}
        style={{ left: 'calc(50% - 54px)', top: row.height / 2 + RING_DROP - 54 }}
      >
        <path
          d="M54 14 88.6 34V74L54 94 19.4 74V34Z"
          className="fill-primary stroke-primary"
          strokeWidth="18"
          strokeLinejoin="round"
        />
        <path
          d="M36 55l13 13 24-27"
          pathLength={1}
          className={cn('otp-tick stroke-on-primary', phase === 'badge' && 'otp-tick-on')}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
```

- [ ] **Step 3: Add the CSS**

In `globals.css`, directly after the `.otp-shake { … }` rule:

```css
/* Code boxes dealt out from the middle, and the petals they become (otp-flower.tsx, ADR 065). */
.otp-deal {
  animation: otp-deal 320ms cubic-bezier(0.2, 0.9, 0.3, 1.1) backwards;
}
.otp-petal {
  transition-property: transform, opacity;
  transition-timing-function: cubic-bezier(0.5, 0, 0.2, 1), linear;
}
.otp-tick {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0;
}
.otp-tick-on {
  stroke-dashoffset: 0;
  opacity: 1;
  transition: stroke-dashoffset 200ms ease-out 420ms;
}
@keyframes otp-deal {
  from {
    transform: translateX(var(--deal-x, 0)) scale(0.4);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .otp-deal,
  .otp-shake {
    animation: none;
  }
  .otp-petal,
  .otp-tick-on {
    transition: none;
  }
}
```

With the shake off, `onAnimationEnd` never clears `shaking`. That only leaves an inert class on the row.

- [ ] **Step 4: Wire `OtpField`**

In `form.tsx`:

1. Import: `import { OtpFlower, useReducedMotion } from './otp-flower';`, and add `type CSSProperties` to the React import.
2. Add to `OtpFieldProps`:

```tsx
  /** Turn the boxes into spinning petals while checking, then the brand hexagon (ADR 065). */
  flower?: boolean;
```

3. Destructure `flower` and, after `const state`, add:

```tsx
const rowRef = useRef<HTMLDivElement>(null);
const reduced = useReducedMotion();
/** The petals or the hexagon stand in for the boxes. */
const away = !!flower && (state === 'success' || (state === 'busy' && !reduced));
```

4. Wrap the row in `<div className="relative">…</div>`. Give the row `ref={rowRef}` and this class:

```tsx
className={cn(
  'flex gap-2 transition-opacity duration-150 sm:gap-2.5',
  away && 'opacity-0',
  shaking && 'otp-shake',
)}
```

5. Replace the box wrapper's class and style:

```tsx
className={cn(
  'relative h-14 min-w-0 flex-1 sm:h-16',
  state === 'success' && !flower && 'otp-done',
  flower && 'otp-deal',
)}
style={
  flower
    ? ({
        '--deal-x': `${(2.5 - i) * 115}%`,
        animationDelay: `${i * 36}ms`,
      } as CSSProperties)
    : state === 'success'
      ? { animationDelay: `${i * 45}ms` }
      : undefined
}
```

6. After the row, inside the new wrapper:

```tsx
{
  flower ? <OtpFlower status={state} rowRef={rowRef} reduced={reduced} /> : null;
}
```

- [ ] **Step 5: Turn it on in the code step of `login.tsx`**

Only the final `return` of `LoginOtp` changes; the `secondFactor` block does not.

1. Delete the round icon `<div key={verified ? 'ok' : 'wait'} …>…</div>` above the heading.
2. Replace the heading:

```tsx
<h1
  className={cn(
    'text-[28px] leading-tight font-bold tracking-[-0.02em] sm:text-[32px]',
    verified ? 'text-success' : 'text-[#0a2640]',
  )}
>
  {verified
    ? t('otpVerified')
    : busy
      ? t('verifying')
      : firstName
        ? t('otpHeadingNamed', { name: firstName })
        : t('otpHeading')}
</h1>
```

3. Add `flower` to that `OtpField`.
4. Replace the status paragraph, which would sit under the petals, with a screen-reader one:

```tsx
<p role="status" aria-live="polite" className="sr-only" data-testid="otp-status">
  {busy ? t('verifying') : verified ? t('otpVerified') : null}
</p>
```

5. The petals use the space under the boxes. Change the resend block's opening tag to:

```tsx
<div
  inert={busy || verified}
  className={cn(
    'mt-11 flex min-h-[90px] flex-wrap content-start items-center gap-x-1 border-t border-[#e3e8ee] pt-4 text-sm transition-opacity duration-150',
    (busy || verified) && 'opacity-0',
  )}
>
```

6. Remove the `MessageSquare`, `Check` and `Spinner` imports that lint reports as unused.

- [ ] **Step 6: Add stories**

In `form.stories.tsx`, after `OtpLocked`:

```tsx
function OtpFlowerDemo({ status }: { status: 'busy' | 'success' | 'error' }) {
  return (
    <div className="max-w-sm pb-32">
      <OtpField
        flower
        value={status === 'error' ? '' : '123456'}
        onChange={() => {}}
        label="Weka namba ya uthibitisho"
        cellLabel={(i) => `Tarakimu ${i + 1} kati ya 6`}
        status={status}
        error={status === 'error' ? 'Namba si sahihi. Majaribio 3 yamebaki.' : undefined}
      />
    </div>
  );
}
export const OtpChecking: StoryObj = { render: () => <OtpFlowerDemo status="busy" /> };
export const OtpRejected: StoryObj = { render: () => <OtpFlowerDemo status="error" /> };
export const OtpAccepted: StoryObj = { render: () => <OtpFlowerDemo status="success" /> };
```

- [ ] **Step 7: Check and test**

```powershell
pnpm --filter @harusi/web typecheck
pnpm --filter @harusi/web lint
pnpm --filter @harusi/web test
```

Expected: clean. Then build for the end-to-end tests:

```powershell
$env:NEXT_DIST_DIR = ".next-prod"
pnpm --filter @harusi/web exec node scripts/copy-ocr-assets.mjs
pnpm --filter @harusi/web exec next build
```

Start `pnpm --filter @harusi/web exec next start -p 3100` as a background task with the same `NEXT_DIST_DIR`. First make sure nothing else is already on port 3100, or Playwright will test the wrong build. Then:

```powershell
pnpm --filter @harusi/web exec playwright test login-otp organizer ops a11y
```

Expected: PASS at both sizes. Stop the server you started, then run `git checkout apps/web/next-env.d.ts`.

- [ ] **Step 8: Look at it**

In the Browser pane at 320, 360 and 1280 px, in Swahili and English: right code, wrong code, reduced motion. Nothing on the page may jump, and the ring must not touch the heading or leave the card. Screenshot the ring and the badge.

- [ ] **Step 9: Commit**

```powershell
git add apps/web
git commit -m "feat(web): turn the sign-in code boxes into the KadiSasa hexagon" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: App code field

**Files:**

- Create: `apps/mobile/src/lib/otp-code.ts`, `apps/mobile/src/ui/otp-field.tsx`
- Test: `apps/mobile/src/lib/otp-code.test.ts`
- Modify: `apps/mobile/app/(auth)/otp.tsx`

**Interfaces:**

- Consumes: Task 1 module; `useColors`, `radius`, `spacing` from `src/lib/theme`; `Txt` from `src/ui/kit`.
- Produces: `readOtp(text: string): string`; `OtpField({ value, onChange, label, status, error, announcement, locked })` with `OtpStatus = 'idle' | 'busy' | 'success' | 'error'`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { readOtp } from './otp-code';

describe('readOtp', () => {
  it('keeps typed digits, up to six', () => {
    expect(readOtp('12')).toBe('12');
    expect(readOtp('12a3')).toBe('123');
    expect(readOtp('1234567')).toBe('123456');
  });
  it('finds the code in a pasted message', () => {
    expect(readOtp('Kadi Sasa 2026: namba yako ni 482913.')).toBe('482913');
  });
  it('reads a code pasted with a space', () => {
    expect(readOtp('482 913')).toBe('482913');
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `pnpm --filter @harusi/mobile test`
Expected: FAIL, cannot resolve `./otp-code`.

- [ ] **Step 3: Implement `otp-code.ts`**

```ts
/** The sign-in code in typed, pasted or autofilled text: a whole six-digit number, else its digits. */
export function readOtp(text: string): string {
  return /\b(\d{6})\b/.exec(text)?.[1] ?? text.replace(/\D/g, '').slice(0, 6);
}
```

Run: `pnpm --filter @harusi/mobile test`
Expected: PASS.

- [ ] **Step 4: Create `otp-field.tsx`**

```tsx
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Path } from 'react-native-svg';
import {
  badgePose,
  OTP_CELLS,
  otpMotion,
  PETAL,
  RING_DROP,
  ringPose,
  rowX,
  settleAngle,
} from '@harusi/ui-tokens/otp-motion';
import { readOtp } from '../lib/otp-code';
import { radius, spacing, useColors } from '../lib/theme';
import { Txt } from './kit';

export type OtpStatus = 'idle' | 'busy' | 'success' | 'error';

const CELLS = Array.from({ length: OTP_CELLS }, (_, i) => i);
const GAP = spacing.sm;
const HEIGHT = 56;
const RADIUS = 48;
const native = Platform.OS !== 'web';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

const go = (value: Animated.Value, toValue: number, duration: number) =>
  Animated.timing(value, {
    toValue,
    duration,
    easing: Easing.bezier(0.5, 0, 0.2, 1),
    useNativeDriver: native,
  });

/**
 * Sign-in code boxes (ADR 065). One transparent input covers six drawn boxes, so SMS autofill, paste
 * and the number pad work as on any field. Checking curls the boxes into spinning petals; acceptance
 * closes them into the KadiSasa hexagon. The ring hangs below the row: fade what is under it while
 * `status` is `busy` or `success`.
 */
export function OtpField({
  value,
  onChange,
  label,
  status,
  error,
  announcement,
  locked,
}: {
  value: string;
  onChange: (code: string) => void;
  label: string;
  status: OtpStatus;
  error?: string | null;
  /** Said by the screen reader when it changes. */
  announcement?: string | null;
  locked?: boolean;
}) {
  const c = useColors();
  const reduced = useReducedMotion();
  const input = useRef<TextInput>(null);
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  const deal = useRef(new Animated.Value(0)).current;
  const curl = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const close = useRef(new Animated.Value(0)).current;
  const tick = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    go(deal, 1, otpMotion.dealMs).start();
  }, [deal]);

  useEffect(() => {
    const settle = () =>
      spin.stopAnimation((deg) => {
        spin.setValue(settleAngle(deg));
        go(spin, 0, otpMotion.uncurlMs).start();
      });
    if (status === 'busy') {
      if (reduced) return;
      close.setValue(0);
      tick.setValue(0);
      spin.setValue(0);
      go(curl, 1, otpMotion.curlMs).start();
      Animated.loop(
        Animated.timing(spin, {
          toValue: 360,
          duration: otpMotion.spinMs,
          easing: Easing.linear,
          useNativeDriver: native,
        }),
      ).start();
    } else if (status === 'success') {
      settle();
      if (reduced) {
        curl.setValue(1);
        close.setValue(1);
        tick.setValue(1);
        return;
      }
      Animated.sequence([
        Animated.parallel([go(curl, 1, otpMotion.closeMs / 2), go(close, 1, otpMotion.closeMs)]),
        go(tick, 1, otpMotion.tickMs),
      ]).start();
    } else {
      settle();
      close.setValue(0);
      tick.setValue(0);
      go(curl, 0, otpMotion.uncurlMs).start(({ finished }) => {
        if (!finished || status !== 'error' || reduced) return;
        shake.setValue(0);
        go(shake, 1, otpMotion.shakeMs).start();
      });
    }
  }, [status, reduced, curl, spin, close, tick, shake]);

  useEffect(() => {
    if (status !== 'success' && status !== 'error') return;
    if (status === 'error') input.current?.focus();
    if (!native) return;
    const kind = Haptics.NotificationFeedbackType;
    Haptics.notificationAsync(status === 'success' ? kind.Success : kind.Error).catch(() => {});
  }, [status]);

  useEffect(() => {
    if (announcement) AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);

  const cell = Math.max(0, (width - GAP * (OTP_CELLS - 1)) / OTP_CELLS);

  return (
    <View style={{ gap: spacing.sm, zIndex: 1 }}>
      <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{
            flexDirection: 'row',
            gap: GAP,
            opacity: curl.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0, 0] }),
            transform: [
              {
                translateX: shake.interpolate({
                  inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
                  outputRange: [0, -6, 6, -4, 3, 0],
                }),
              },
            ],
          }}
        >
          {CELLS.map((i) => {
            const active = focused && status === 'idle' && value.length === i;
            return (
              <Animated.View
                key={i}
                style={{
                  width: cell,
                  height: HEIGHT,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderRadius: radius.input,
                  backgroundColor: c.surface,
                  borderColor:
                    status === 'error'
                      ? c.danger
                      : active
                        ? c.primary
                        : value[i]
                          ? c.muted
                          : c.border,
                  opacity: reduced ? 1 : deal,
                  transform: reduced
                    ? []
                    : [
                        {
                          translateX: deal.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-rowX(i, width, GAP), 0],
                          }),
                        },
                        { scale: deal.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
                      ],
                }}
              >
                <Txt size={24} bold>
                  {value[i] ?? ''}
                </Txt>
              </Animated.View>
            );
          })}
        </Animated.View>

        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{ position: 'absolute', left: width / 2, top: HEIGHT / 2 }}
        >
          {/* A zero-size view at the ring's centre, so the spin turns around it. */}
          <Animated.View
            style={{
              position: 'absolute',
              top: RING_DROP,
              width: 0,
              height: 0,
              transform: [
                {
                  rotate: spin.interpolate({
                    inputRange: [-360, 360],
                    outputRange: ['-360deg', '360deg'],
                  }),
                },
              ],
            }}
          >
            {CELLS.map((i) => {
              const ring = ringPose(i, RADIUS);
              const badge = badgePose(i, RADIUS);
              const curve = {
                inputRange: [i * 0.06, i * 0.06 + 0.7],
                extrapolate: 'clamp' as const,
              };
              const pull = (by: number) =>
                close.interpolate({ inputRange: [0, 1], outputRange: [0, by] });
              return (
                <Animated.View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: -PETAL.width / 2,
                    top: -PETAL.height / 2,
                    width: PETAL.width,
                    height: PETAL.height,
                    borderRadius: PETAL.width / 2,
                    backgroundColor: c.primary,
                    opacity: Animated.multiply(
                      curl.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
                      close.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
                    ),
                    transform: [
                      {
                        translateX: Animated.add(
                          curl.interpolate({
                            ...curve,
                            outputRange: [rowX(i, width, GAP), ring.x],
                          }),
                          pull(badge.x - ring.x),
                        ),
                      },
                      {
                        translateY: Animated.add(
                          curl.interpolate({
                            ...curve,
                            outputRange: [-RING_DROP, ring.y - RING_DROP],
                          }),
                          pull(badge.y - ring.y),
                        ),
                      },
                      {
                        rotate: curl.interpolate({
                          ...curve,
                          outputRange: ['0deg', `${ring.rotate}deg`],
                        }),
                      },
                    ],
                  }}
                />
              );
            })}
          </Animated.View>
          <Animated.View
            style={{
              position: 'absolute',
              left: -54,
              top: RING_DROP - 54,
              width: 108,
              height: 108,
              opacity: close.interpolate({
                inputRange: [0, 0.3, 0.8, 1],
                outputRange: [0, 0, 1, 1],
              }),
              transform: [
                { scale: close.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
              ],
            }}
          >
            <Svg width={108} height={108} viewBox="0 0 108 108">
              <Path
                d="M54 14 88.6 34V74L54 94 19.4 74V34Z"
                fill={c.primary}
                stroke={c.primary}
                strokeWidth={18}
                strokeLinejoin="round"
              />
            </Svg>
            <Animated.View
              style={{
                position: 'absolute',
                opacity: tick,
                transform: [
                  { scale: tick.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                ],
              }}
            >
              <Svg width={108} height={108} viewBox="0 0 108 108">
                <Path
                  d="M36 55l13 13 24-27"
                  fill="none"
                  stroke={c.onPrimary}
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Animated.View>
          </Animated.View>
        </View>

        {/* Stays editable while checking: turning it off would drop the keyboard and bring it back. */}
        <TextInput
          ref={input}
          value={value}
          onChangeText={(text) => {
            if (status === 'busy' || status === 'success') return;
            onChange(readOtp(text));
          }}
          editable={!locked}
          accessibilityLabel={label}
          keyboardType="number-pad"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          importantForAutofill="yes"
          autoFocus
          caretHidden
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            color: 'transparent',
            backgroundColor: 'transparent',
            fontSize: 16,
          }}
        />
      </View>
      {error ? (
        <Txt size={14} color={c.danger}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}
```

- [ ] **Step 5: Use it in `otp.tsx`**

1. Imports: add `View` to the `react-native` import, `import { OtpField } from '../../src/ui/otp-field';` and `import { spacing, useColors } from '../../src/lib/theme';`. Keep `Field`; the name step uses it.
2. State, beside `busy`:

```tsx
const [verified, setVerified] = useState(false);
const [locked, setLocked] = useState(false);
const c = useColors();
```

3. In `complete`, replace the body of `try` so the badge shows while the session loads:

```tsx
const s = await proof();
if (!s.user.name?.trim() || s.user.name === s.user.phoneE164) return setNeedName(true);
setVerified(true);
await refresh();
router.replace('/events');
```

and in `catch (e)`, after `const err` and `const reason`:

```tsx
setVerified(false);
setCode('');
setLocked(err.code === 'locked');
```

4. Move the resend button's inline `onPress` function, unchanged, into `const resend = async () => { … }` above the final `return`, and add `setLocked(false);` next to its `setWait(30);`.
5. Before the final `return`:

```tsx
const status = verified ? 'success' : busy ? 'busy' : error ? 'error' : 'idle';
const away = status === 'busy' || status === 'success';
```

6. Replace the contents of the final `Screen` (title, sent line, `Field`, both ghost buttons, `Banner`):

```tsx
      <Txt size={24} bold color={verified ? c.success : undefined}>
        {verified ? t('auth.otpVerified') : busy ? t('auth.verifying') : t('auth.otpTitle')}
      </Txt>
      <Txt>{t('auth.otpSent', { phone: formatPhone(phone ?? '', 'TZ') })}</Txt>
      <OtpField
        label={t('auth.otpLabel')}
        value={code}
        status={status}
        error={error}
        locked={locked}
        announcement={verified ? t('auth.otpVerified') : busy ? t('auth.verifying') : error}
        onChange={(next) => {
          setError(null);
          setCode(next);
          // Checks itself on the sixth digit, typed, pasted, or filled from the SMS.
          if (next.length === 6 && next !== code) void verify(next);
        }}
      />
      <View
        pointerEvents={away ? 'none' : 'auto'}
        style={{ gap: spacing.md, opacity: away ? 0 : 1 }}
      >
        <Button
          variant="ghost"
          label={wait > 0 ? t('auth.resendIn', { seconds: wait }) : t('auth.resend')}
          disabled={wait > 0}
          onPress={resend}
        />
        <Button variant="ghost" label={t('auth.changePhone')} onPress={() => router.back()} />
        <Banner text={t('auth.trust')} />
      </View>
```

- [ ] **Step 6: Check**

Run: `pnpm --filter @harusi/mobile typecheck; pnpm --filter @harusi/mobile lint; pnpm --filter @harusi/mobile test`
Expected: clean, all pass.

- [ ] **Step 7: Look at it in Expo web**

Start `expo start --web` from `apps/mobile` through `.claude/launch.json` and the Browser pane, at 320 and 390 px wide. Check typing, paste, a wrong code, a right code and reduced motion in both languages. Expo web does not prove native-driver smoothness, haptics or SMS autofill.

- [ ] **Step 8: Commit**

```powershell
git add apps/mobile
git commit -m "feat(mobile): six-box sign-in code with the KadiSasa hexagon" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Decision record and final checks

**Files:**

- Create: `docs/adr/065-sign-in-code-motion.md`
- Modify: `docs/spec/ui.md` §17.13

- [ ] **Step 1: Write the ADR**

```markdown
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
```

- [ ] **Step 2: Link it from `docs/spec/ui.md`**

Append to the §17.13 paragraph: `One exception: checking a sign-in code (ADR 065).`

- [ ] **Step 3: Format and run everything touched**

```powershell
git add -A
$changed = git diff --cached --name-only --diff-filter=d origin/main
pnpm exec prettier --write --ignore-unknown $changed
pnpm --filter @harusi/ui-tokens test
pnpm --filter @harusi/web typecheck
pnpm --filter @harusi/web test
pnpm --filter @harusi/mobile typecheck
pnpm --filter @harusi/mobile test
```

Expected: all pass.

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "docs(adr): record the sign-in code motion exception" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 5: Hand over**

Report what passed, and that a real low-end Android phone must still be checked for smoothness, vibration and SMS autofill before an app release. Pushing needs the user's approval: green merges to `main` release automatically.
