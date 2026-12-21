import { useEffect, useRef, useState } from 'react';
import { playChime } from '@/lib';
import type { LogEvent, MarketStage, TradeOffer } from '../types';

export type GameAlert =
  | { readonly id: string; readonly kind: 'offer' | 'deal' | 'declined'; readonly playerId: string }
  | { readonly id: string; readonly kind: 'place' }
  | { readonly id: string; readonly kind: 'night'; readonly night: number };

interface AlertSource {
  readonly offers: readonly TradeOffer[];
  readonly log: readonly LogEvent[];
  readonly night: number;
  readonly stage: MarketStage;
  readonly over: boolean;
}

const ALERT_MS = 5000;
const MAX_ALERTS = 4;
const TRADE_NOTES = [880, 1320] as const;
const PHASE_NOTES = [523, 659, 784] as const;

const alertFromLog = (e: LogEvent, me: string, id: string): GameAlert | null => {
  if (e.kind === 'deal' && (e.a === me || e.b === me)) return { id, kind: 'deal', playerId: e.a === me ? e.b : e.a };
  if (e.kind === 'declined' && e.from === me) return { id, kind: 'declined', playerId: e.to };
  return null;
};

const phaseAlert = ({ night, stage }: AlertSource): GameAlert =>
  stage === 'place' ? { id: `place-${night}`, kind: 'place' } : { id: `night-${night}`, kind: 'night', night };

// Server state arrives over the socket; turns changes that need `me` into toasts + a chime.
export const useGameAlerts = (src: AlertSource, me: string) => {
  const { offers, log, night, stage, over } = src;

  const seenOfferIds = useRef<ReadonlySet<number> | null>(null);
  const seenLogLength = useRef(log.length);
  const seenPhase = useRef(`${night}:${stage}`);

  const [alerts, setAlerts] = useState<readonly GameAlert[]>([]);

  useEffect(() => {
    const incoming = offers.filter((o) => o.to === me);
    const prev = seenOfferIds.current;
    const fresh: GameAlert[] = prev === null ? [] : incoming
      .filter((o) => !prev.has(o.id))
      .map((o) => ({ id: `offer-${o.id}`, kind: 'offer', playerId: o.from }));
    seenOfferIds.current = new Set(incoming.map((o) => o.id));

    log.slice(seenLogLength.current).forEach((e, k) => {
      const alert = alertFromLog(e, me, `log-${seenLogLength.current + k}`);
      if (alert) fresh.push(alert);
    });
    seenLogLength.current = log.length;

    const phase = `${night}:${stage}`;
    const phaseChanged = phase !== seenPhase.current && !over;
    seenPhase.current = phase;
    if (phaseChanged) fresh.push(phaseAlert({ offers, log, night, stage, over }));

    if (fresh.length === 0) return;
    playChime(phaseChanged ? PHASE_NOTES : TRADE_NOTES);
    setAlerts((current) => [...current, ...fresh].slice(-MAX_ALERTS));
  }, [offers, log, night, stage, over, me]);

  useEffect(() => {
    if (alerts.length === 0) return undefined;
    const timer = setTimeout(() => setAlerts((current) => current.slice(1)), ALERT_MS);
    return () => clearTimeout(timer);
  }, [alerts]);

  const dismiss = (id: string) => setAlerts((current) => current.filter((a) => a.id !== id));

  return { alerts, dismiss };
};
