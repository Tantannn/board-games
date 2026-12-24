import { useEffect, useRef } from 'react';
import { tipPosition } from './tipLogic';

// React 18 types lack the `popover` attribute; it still reaches the DOM.
const MANUAL_POPOVER = { popover: 'manual' };

/**
 * Hover/focus tooltip for its parent element. A popover lives in the top layer, so the
 * scrolling table column and the card's own transforms cannot clip it.
 */
export const MiniTip = ({ title, text }: { readonly title: string; readonly text: string }) => {
  const tip = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = tip.current;
    const card = el?.parentElement;
    if (!el || !card) return undefined;

    const show = () => {
      el.togglePopover(true);
      const { left, top } = tipPosition(card.getBoundingClientRect(), { width: el.offsetWidth, height: el.offsetHeight },
        { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight });
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    };
    const hide = () => { el.togglePopover(false); };

    card.addEventListener('pointerenter', show);
    card.addEventListener('pointerleave', hide);
    card.addEventListener('focusin', show);
    card.addEventListener('focusout', hide);
    return () => {
      card.removeEventListener('pointerenter', show);
      card.removeEventListener('pointerleave', hide);
      card.removeEventListener('focusin', show);
      card.removeEventListener('focusout', hide);
    };
  }, []);

  return (
    <span ref={tip} className="sl-tip" role="tooltip" {...MANUAL_POPOVER}>
      <strong>{title}</strong>{text}
    </span>
  );
};
