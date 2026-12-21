export type TimerMode = 'off' | 'advance' | 'overtime';
export type ClockStep = 'draft' | 'turn';

export interface TimerSettings {
  readonly mode: TimerMode;
  readonly seconds: Readonly<Record<ClockStep, number>>;
}

export const TIMER_MODES = ['off', 'advance', 'overtime'] as const satisfies readonly TimerMode[];
export const CLOCK_STEPS = ['draft', 'turn'] as const satisfies readonly ClockStep[];
export const MIN_STEP_SEC = 15;
export const MAX_STEP_SEC = 900;
/** Server accepts "time's up" this early, to absorb client/server clock drift. */
export const TIME_UP_SKEW_MS = 2000;

export const DEFAULT_TIMER: TimerSettings = { mode: 'off', seconds: { draft: 30, turn: 90 } };

export const clampStepSec = (n: unknown, fallback: number): number =>
  typeof n === 'number' && Number.isFinite(n)
    ? Math.min(MAX_STEP_SEC, Math.max(MIN_STEP_SEC, Math.round(n)))
    : fallback;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isMode = (v: unknown): v is TimerMode => typeof v === 'string' && (TIMER_MODES as readonly string[]).includes(v);

// setupData comes from whoever created the room: parse, never trust.
export const parseTimer = (setupData: unknown): TimerSettings => {
  const timer = isRecord(setupData) ? setupData.timer : undefined;
  if (!isRecord(timer) || !isMode(timer.mode)) return DEFAULT_TIMER;
  const seconds = isRecord(timer.seconds) ? timer.seconds : {};
  return {
    mode: timer.mode,
    seconds: {
      draft: clampStepSec(seconds.draft, DEFAULT_TIMER.seconds.draft),
      turn: clampStepSec(seconds.turn, DEFAULT_TIMER.seconds.turn),
    },
  };
};

export const stepDeadline = (timer: TimerSettings, step: ClockStep, nowMs: number): number | null =>
  timer.mode === 'off' ? null : nowMs + timer.seconds[step] * 1000;

/** m:ss, with a leading minus once the deadline has passed (overtime). */
export const formatClock = (remainingMs: number): string => {
  const total = Math.ceil(Math.abs(remainingMs) / 1000);
  const sign = remainingMs < 0 && total > 0 ? '-' : '';
  return `${sign}${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};
