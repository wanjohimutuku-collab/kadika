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
