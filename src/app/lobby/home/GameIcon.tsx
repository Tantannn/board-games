import type { ReactNode } from 'react';

const SHAPES: Readonly<Record<string, ReactNode>> = {
  'night-market': <><path d="M9 4h6" /><path d="M10 4v2h4V4" /><path d="M8 6h8l2 5-2 7H8l-2-7 2-5z" /><path d="M12 18v3" /><path d="M12 10v4" /></>,
  starhold: <><polygon points="12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9 12 2" /><circle cx="12" cy="12" r="2.2" /></>,
  caravan: <><circle cx="12" cy="12" r="9" /><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8" /></>,
  cloudport: <><ellipse cx="12" cy="10" rx="8" ry="4.5" /><path d="M9 14.5v3h6v-3" /><path d="M4 10H2" /><path d="M20 10h2" /><path d="M6 19h12" /></>,
  reliquary: <><path d="M7 4h10v4a5 5 0 0 1-10 0V4z" /><path d="M12 13v6" /><path d="M8 21h8" /><path d="M7 6H4v2a3 3 0 0 0 3 3" /><path d="M17 6h3v2a3 3 0 0 1-3 3" /></>,
  'seven-megastructures': <><path d="M12 3L2 20h20L12 3z" /><path d="M12 3v17" /><path d="M7 12h10" /></>,
  embergate: <><path d="M5 20V11a7 7 0 0 1 14 0v9" /><path d="M3 20h18" /><path d="M12 10c1.5 1.8 2.5 3 2.5 4.8a2.5 2.5 0 0 1-5 0c0-1.8 1-3 2.5-4.8z" /></>,
  'crown-and-dagger': <><path d="M4 10l2-5 6 3 6-3 2 5H4z" /><path d="M6 14l12 6" /><path d="M18 14L6 20" /></>,
  'sealed-letters': <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /><circle cx="12" cy="13" r="2" fill="currentColor" /></>,
  'bloom-and-thorn': <><path d="M12 21V11" /><path d="M12 11c-3.5 0-6-2.5-6-6 3.5 0 6 2.5 6 6z" /><path d="M12 11c3.5 0 6-2.5 6-6-3.5 0-6 2.5-6 6z" /><path d="M12 16c-2.5 0-4.5 1-5.5 2.5" /><path d="M12 15c2.5 0 4.5 1 5.5 2.5" /></>,
  'false-light': <><path d="M10 9h4l1.5 12h-7L10 9z" /><path d="M9.5 9V5.5L12 3l2.5 2.5V9" /><path d="M6.5 6L3 4.5" /><path d="M6.5 8L3 9.5" /><path d="M17.5 6L21 4.5" /><path d="M17.5 8L21 9.5" /></>,
};

const FALLBACK = <><rect x="4" y="4" width="16" height="16" rx="3" /><circle cx="12" cy="12" r="2" /></>;

/** Line icon per game; unknown ids get a plain tile so a new game never breaks the lobby. */
export const GameIcon = ({ id, size = 22 }: { readonly id: string; readonly size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {SHAPES[id] ?? FALLBACK}
  </svg>
);
