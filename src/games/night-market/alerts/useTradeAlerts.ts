import { useEffect, useRef, useState } from 'react';
import { playChime } from '@/lib';
import type { LogEvent, TradeOffer } from '../types';

export interface TradeAlert {
  readonly id: string;
  readonly kind: 'offer' | 'deal' | 'declined';
  readonly playerId: string;
}

const ALERT_MS = 5000;
const MAX_ALERTS = 4;

const alertFromLog = (e: LogEvent, me: string, id: string): TradeAlert | null => {
  if (e.kind === 'deal' && (e.a === me || e.b === me)) return { id, kind: 'deal', playerId: e.a === me ? e.b : e.a };
  if (e.kind === 'declined' && e.from === me) return { id, kind: 'declined', playerId: e.to };
  return null;
};

// Server state arrives over the socket; this turns new offers/deals for `me` into toasts + a chime.
export const useTradeAlerts = (offers: readonly TradeOffer[], log: readonly LogEvent[], me: string) => {
  const seenOfferIds = useRef<ReadonlySet<number> | null>(null);
  const seenLogLength = useRef(log.length);

  const [alerts, setAlerts] = useState<readonly TradeAlert[]>([]);

  useEffect(() => {
    const incoming = offers.filter((o) => o.to === me);
    const prev = seenOfferIds.current;
    const fresh: TradeAlert[] = prev === null ? [] : incoming
      .filter((o) => !prev.has(o.id))
      .map((o) => ({ id: `offer-${o.id}`, kind: 'offer', playerId: o.from }));
    seenOfferIds.current = new Set(incoming.map((o) => o.id));

    log.slice(seenLogLength.current).forEach((e, k) => {
      const alert = alertFromLog(e, me, `log-${seenLogLength.current + k}`);
      if (alert) fresh.push(alert);
    });
    seenLogLength.current = log.length;

    if (fresh.length === 0) return;
    playChime();
    setAlerts((current) => [...current, ...fresh].slice(-MAX_ALERTS));
  }, [offers, log, me]);

  useEffect(() => {
    if (alerts.length === 0) return undefined;
    const timer = setTimeout(() => setAlerts((current) => current.slice(1)), ALERT_MS);
    return () => clearTimeout(timer);
  }, [alerts]);

  const dismiss = (id: string) => setAlerts((current) => current.filter((a) => a.id !== id));

  return { alerts, dismiss };
};
