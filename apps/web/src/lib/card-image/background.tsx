import type { CustomCardBackground } from '@harusi/schemas';
import { CARD_H, CARD_W, safeImageSrc } from './custom-layout';

/** CSS background properties for a card paper / canvas layer. */
export function backgroundContainerStyle(
  bg: CustomCardBackground | undefined,
  fallbackColor: string,
): Record<string, string | number> {
  if (bg?.type === 'gradient' && bg.gradient) {
    return { backgroundImage: bg.gradient };
  }
  if (bg?.type === 'color' && bg.color) {
    return { backgroundColor: bg.color };
  }
  return { backgroundColor: fallbackColor };
}

export function hasCustomBackground(bg?: CustomCardBackground): boolean {
  if (!bg) return false;
  if (bg.type === 'gradient' && bg.gradient) return true;
  if (bg.type === 'image' && safeImageSrc(bg.imageUrl)) return true;
  return false;
}

/**
 * Renders an uploaded background photo + optional tinted scrim inside any Satori template container
 * (`position: relative; overflow: hidden`). Non-image backgrounds render nothing.
 */
export function CardBackgroundPhoto({
  bg,
  defaultOverlayColor,
  defaultOverlayOpacity = 72,
}: {
  bg?: CustomCardBackground;
  defaultOverlayColor: string;
  defaultOverlayOpacity?: number;
}) {
  if (bg?.type !== 'image') return null;
  const src = safeImageSrc(bg.imageUrl);
  if (!src) return null;
  const opacity = bg.overlayOpacity ?? defaultOverlayOpacity;
  const tint = bg.overlayColor || defaultOverlayColor;
  return (
    <>
      <img
        src={src}
        alt=""
        width={CARD_W}
        height={CARD_H}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />
      {opacity > 0 ? (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            backgroundColor: tint,
            opacity: opacity / 100,
          }}
        />
      ) : null}
    </>
  );
}
