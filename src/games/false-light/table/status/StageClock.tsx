import { useEffect, useRef, useState } from 'react';
import { t } from '../../messages';

interface StageClockProps {
  /** Server epoch ms. */
  readonly endsAt: number;
  /** Null for spectators; the server re-checks the deadline. */
  readonly onTimeUp: (() => void) | null;
}

const TICK_MS = 250;
const RETRY_MS = 1500;
const WARN_SEC = 5;

export const StageClock = ({ endsAt, onTimeUp }: StageClockProps) => {
  const lastCallAt = useRef(0);

  const [now, setNow] = useState(() => Date.now());

  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));

  // Sync with the wall clock.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  // Tell the server time is up; retry while still at 0 (it rejects calls that arrive early).
  useEffect(() => {
    if (onTimeUp === null || now < endsAt || now - lastCallAt.current < RETRY_MS) return;
    lastCallAt.current = now;
    onTimeUp();
  }, [onTimeUp, endsAt, now]);

  return (
    <span className={`fl-clock ${seconds <= WARN_SEC ? 'fl-clock-warn' : ''}`} role="timer" aria-label={t('timeLeft')}>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  );
};
