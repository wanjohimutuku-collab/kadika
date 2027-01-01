'use client';

import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/**
 * Soft photo loading: the photo fades in once it has loaded, instead of popping in line by line.
 *
 * The fade sits on a wrapping span, so the image keeps its own classes and transitions (hover zoom
 * and the like). The span is inline by default, which leaves the image's layout as it was; pass
 * `wrapperClassName` (e.g. "block size-full") where the image fills a box. The global reduced-motion
 * rule turns the fade off.
 */
export function FadeImage({
  wrapperClassName,
  onLoad,
  alt,
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & { alt: string; wrapperClassName?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span
      className={cn(
        'transition-opacity duration-200 ease-out',
        loaded ? 'opacity-100' : 'opacity-0',
        wrapperClassName,
      )}
    >
      <img
        {...props}
        alt={alt}
        // A photo already in the cache can finish before React attaches onLoad.
        ref={(el) => {
          if (el?.complete && el.naturalWidth > 0) setLoaded(true);
        }}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
      />
    </span>
  );
}
