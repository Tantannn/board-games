import { useEffect, useRef, useState } from 'react';
import { t } from '../messages';
import { formatClock, type TimerMode } from './timerLogic';

interface PhaseClockProps {
  /** Server epoch ms; null = no clock this phase. */
  readonly endsAt: number | null;
  readonly mode: TimerMode;
  /** Only for seated players in auto mode; the server re-checks the deadline. */
  readonly onTimeUp?: (() => void) | undefined;
}

const TICK_MS = 500;
const RETRY_MS = 2000;
const WARN_MS = 10_000;

const clockTone = (remaining: number): string => {
  if (remaining < 0) return 'nm-clock-over';
  if (remaining <= WARN_MS) return 'nm-clock-warn';
  return '';
};

export const PhaseClock = ({ endsAt, mode, onTimeUp }: PhaseClockProps) => {
  const lastTimeUpAt = useRef(0);

  const [now, setNow] = useState(() => Date.now());

  const remaining = endsAt === null ? 0 : endsAt - now;

  // Sync with the wall clock while a deadline exists.
  useEffect(() => {
    if (endsAt === null) return undefined;
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [endsAt]);

  // Tell the server time is up; retry while still at 0 (it rejects calls that arrive early).
  useEffect(() => {
    if (!onTimeUp || mode !== 'advance' || endsAt === null || remaining > 0) return;
    if (now - lastTimeUpAt.current < RETRY_MS) return;
    lastTimeUpAt.current = now;
    onTimeUp();
  }, [onTimeUp, mode, endsAt, remaining, now]);

  if (endsAt === null) return null;

  return (
    <span className={`nm-clock ${clockTone(remaining)}`} role="timer" aria-label={remaining < 0 ? t('timer.overtimeLabel') : t('timer.left')}>
      ⏱ {remaining < 0 && `${t('timer.overtimeLabel')} `}{formatClock(remaining)}
    </span>
  );
};
