'use client';

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

/**
 * Tab glide: a highlight that slides to the tab you pick instead of jumping.
 *
 * Put the returned style on one absolutely positioned element inside the (relative) tab list, and
 * mark the selected tab with `aria-selected="true"`. The highlight follows the selected tab's box, so
 * it works on wrapping and horizontally scrolling rows too. The first paint has no transition, so the
 * highlight never flies in from the corner; the global reduced-motion rule turns the slide off.
 */
export function useGlide(listRef: RefObject<HTMLElement | null>, activeKey: string): CSSProperties {
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const tab = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!tab) return;
      setBox({ x: tab.offsetLeft, y: tab.offsetTop, w: tab.offsetWidth, h: tab.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    const raf = requestAnimationFrame(() => setReady(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [listRef, activeKey]);

  if (!box) return { opacity: 0 };
  return {
    width: box.w,
    height: box.h,
    transform: `translate(${box.x}px, ${box.y}px)`,
    transition: ready
      ? 'transform 200ms ease-out, width 200ms ease-out, height 200ms ease-out'
      : 'none',
  };
}
