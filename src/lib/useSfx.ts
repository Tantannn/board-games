import { useEffect, useRef } from 'react';
import { playSfx, type SfxName } from './sfx';

const MAX_PER_BATCH = 3;
const STAGGER_S = 0.14;

/** Plays a sound for each NEW log event (history on first render is silent). Bursts are staggered and capped. */
export const useLogSfx = <E,>(log: readonly E[], pick: (event: E) => SfxName | null): void => {
  const seen = useRef(log.length);

  useEffect(() => {
    if (log.length <= seen.current) {
      seen.current = log.length;
      return;
    }
    const names = log.slice(seen.current).map(pick).filter((n): n is SfxName => n !== null);
    seen.current = log.length;
    names.slice(-MAX_PER_BATCH).forEach((name, k) => playSfx(name, k * STAGGER_S));
  }, [log, pick]);
};

/** Plays once when `flag` turns true (not when it is already true on load). */
export const useSfxOnRise = (flag: boolean, name: SfxName): void => {
  const prev = useRef(flag);

  useEffect(() => {
    if (flag && !prev.current) playSfx(name);
    prev.current = flag;
  }, [flag, name]);
};
