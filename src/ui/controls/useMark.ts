import { useState } from 'react';

/** The single thing the player has marked but not yet confirmed. Click it again to unmark. */
export const useMark = <T extends string | number>() => {
  const [mark, setMark] = useState<T | null>(null);

  return {
    mark,
    toggle: (value: T) => setMark((cur) => (cur === value ? null : value)),
    clear: () => setMark(null),
  };
};
