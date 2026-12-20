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
