'use client';

import { useEffect, useRef, useState } from 'react';
import { cardImageRequest, type CardImageOptions } from './card-canvas';

export interface UseCardImageConfig {
  delayMs?: number;
  enabled?: boolean;
}

/**
 * The `<img src>` for a server-drawn card image. Plain designs get the GET URL directly (the
 * browser caches and cancels it, with rapid edits debounced); a Card Studio or photo-background
 * design too large for a URL is POSTed, debounced, and shown from a blob URL. The previous image
 * stays up while the next one renders.
 */
export function useCardImageSrc(
  options: CardImageOptions,
  extra?: Record<string, string>,
  config?: UseCardImageConfig,
): { src: string | null; pending: boolean; failed: boolean } {
  const enabled = config?.enabled ?? true;
  const req = cardImageRequest(options, extra);
  const key = req.body ? `${req.url}\n${req.body}` : req.url;

  const [debouncedUrl, setDebouncedUrl] = useState<string | null>(() =>
    enabled && !req.body ? req.url : null,
  );
  const [postState, setPostState] = useState<{ key: string; src: string | null; failed: boolean }>({
    key: '',
    src: null,
    failed: false,
  });
  const current = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || req.body) return;
    if (debouncedUrl === null) {
      setDebouncedUrl(req.url);
      return;
    }
    if (debouncedUrl === req.url) return;
    const delay = config?.delayMs ?? 250;
    const timer = setTimeout(() => setDebouncedUrl(req.url), delay);
    return () => clearTimeout(timer);
  }, [enabled, req.body, req.url, debouncedUrl, config?.delayMs]);

  useEffect(() => {
    if (!enabled || !req.body) return;
    const body = req.body;
    const ctrl = new AbortController();
    const delay = config?.delayMs ?? 300;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(req.url, {
          method: 'POST',
          body,
          headers: { 'content-type': 'application/json' },
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const url = URL.createObjectURL(await res.blob());
        if (ctrl.signal.aborted) return URL.revokeObjectURL(url);
        const prev = current.current;
        current.current = url;
        setPostState({ key, src: url, failed: false });
        if (prev) setTimeout(() => URL.revokeObjectURL(prev), 1000);
      } catch {
        if (!ctrl.signal.aborted) setPostState((s) => ({ ...s, key, failed: true }));
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // `key` covers url + body.
  }, [enabled, key, config?.delayMs]);

  useEffect(
    () => () => {
      if (current.current) URL.revokeObjectURL(current.current);
    },
    [],
  );

  if (!enabled) return { src: null, pending: false, failed: false };
  if (!req.body) {
    const src = debouncedUrl ?? req.url;
    return { src, pending: src !== req.url, failed: false };
  }
  return {
    src: postState.src,
    pending: postState.key !== key,
    failed: postState.key === key && postState.failed,
  };
}
