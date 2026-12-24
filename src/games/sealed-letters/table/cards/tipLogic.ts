const GAP = 10;
const EDGE = 8;

interface Box {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
}

interface Size {
  readonly width: number;
  readonly height: number;
}

/** Above the card, or below when there is no room; never past the window's sides. */
export const tipPosition = (card: Box, tip: Size, view: Size): { left: number; top: number } => {
  const above = card.top - GAP - tip.height;
  const centred = card.left + (card.width - tip.width) / 2;
  return {
    left: Math.max(EDGE, Math.min(centred, view.width - tip.width - EDGE)),
    top: above >= EDGE ? above : card.bottom + GAP,
  };
};
