'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Button to tick: after a copy works, the copy button's icon turns into a tick for a moment.
 *
 * `copy(text, key)` writes to the clipboard and returns whether it worked; `copied` is the key of the
 * button that copied last (or null), so one hook can serve several copy buttons on a page.
 */
export function useCopied(ms = 1800) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(
    async (text: string, key = 'default') => {
      try {
        if (!navigator.clipboard) return false;
        await navigator.clipboard.writeText(text);
      } catch {
        return false;
      }
      if (timer.current) clearTimeout(timer.current);
      setCopied(key);
      timer.current = setTimeout(() => setCopied(null), ms);
      return true;
    },
    [ms],
  );

  return { copied, copy };
}
