import { useEffect, useRef, useState } from 'react';
import type { LogEvent } from '../../types';
import { toastMeta, type ToastMeta } from '../cards/roleIcons';

export interface Toast extends ToastMeta {
  readonly id: number;
  readonly event: LogEvent;
  /** How long it stays up, ms. */
  readonly ms: number;
  /** Eliminations and skipped turns get the big treatment. */
  readonly big: boolean;
}

const MAX_QUEUED = 8;
const BIG_KINDS: readonly LogEvent['kind'][] = ['eliminated', 'skipped', 'hacked', 'destroyed'];
const BIG_MS = 6000;
const CALL_MS = 3000;
const NORMAL_MS = 3800;

const durationOf = (e: LogEvent): number => {
  if (BIG_KINDS.includes(e.kind)) return BIG_MS;
  return e.kind === 'called' ? CALL_MS : NORMAL_MS;
};

// Turns new log events into pop-ups shown one at a time, in order (skips and eliminations arrive in a burst). History present on first render is not replayed.
export const useToasts = (log: readonly LogEvent[]) => {
  const seen = useRef(log.length);
  const nextId = useRef(1);

  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    if (log.length <= seen.current) {
      seen.current = log.length;
      return;
    }
    const fresh = log.slice(seen.current).flatMap((event) => {
      const meta = toastMeta(event);
      return meta
        ? [{ ...meta, event, id: nextId.current++, ms: durationOf(event), big: BIG_KINDS.includes(event.kind) }]
        : [];
    });
    seen.current = log.length;
    if (fresh.length > 0) setToasts((cur) => [...cur, ...fresh].slice(-MAX_QUEUED));
  }, [log]);

  const dismiss = (id: number) => setToasts((cur) => cur.filter((x) => x.id !== id));

  return { current: toasts[0] ?? null, waiting: Math.max(0, toasts.length - 1), dismiss };
};
