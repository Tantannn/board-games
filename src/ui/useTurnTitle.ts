import { useEffect } from 'react';

/** Marks the browser tab while it is your turn and the tab is in the background. */
export const useTurnTitle = (mine: boolean, label: string): void => {
  useEffect(() => {
    if (!mine) return undefined;
    const base = document.title.replace(/^● [^|]*\| /, '');
    const mark = () => { document.title = document.hidden ? `● ${label} | ${base}` : base; };
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => {
      document.removeEventListener('visibilitychange', mark);
      document.title = base;
    };
  }, [mine, label]);
};
