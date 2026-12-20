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
