import { useEffect, useRef, useState } from 'react';
import { playChime } from '@/lib';
import { presenceChanges, type Presence } from '../session/presenceLogic';
import type { LogEvent, MarketStage, TradeOffer } from '../types';

export type GameAlert =
  | { readonly id: string; readonly kind: 'offer' | 'deal' | 'declined' | 'left' | 'offline' | 'online'; readonly playerId: string }
  | { readonly id: string; readonly kind: 'place' }
  | { readonly id: string; readonly kind: 'draw' }
  | { readonly id: string; readonly kind: 'night'; readonly night: number };

interface AlertSource {
  readonly offers: readonly TradeOffer[];
  readonly log: readonly LogEvent[];
  readonly night: number;
  readonly stage: MarketStage;
  /** Whose turn it is to build, in the place stage. */
  readonly builder: string | null;
  readonly over: boolean;
  readonly presence: Presence;
}

const ALERT_MS = 5000;
const MAX_ALERTS = 4;
const TRADE_NOTES = [880, 1320] as const;
const PHASE_NOTES = [523, 659, 784] as const;

const alertFromLog = (e: LogEvent, me: string, id: string): GameAlert | null => {
  if (e.kind === 'deal' && (e.a === me || e.b === me)) return { id, kind: 'deal', playerId: e.a === me ? e.b : e.a };
  if (e.kind === 'declined' && e.from === me) return { id, kind: 'declined', playerId: e.to };
  if (e.kind === 'left' && e.player !== me) return { id, kind: 'left', playerId: e.player };
  return null;
};

// Only the moments that need me: new deeds to choose from, and my turn to build.
const phaseAlert = ({ night, stage, builder }: AlertSource, me: string): GameAlert | null => {
  if (stage === 'claim') return { id: `night-${night}`, kind: 'night', night };
  if (stage === 'place' && builder === me) return { id: `place-${night}`, kind: 'place' };
  if (stage === 'draw' && builder === me) return { id: `draw-${night}`, kind: 'draw' };
  return null;
};

// Server state arrives over the socket; turns changes that need `me` into toasts + a chime.
export const useGameAlerts = (src: AlertSource, me: string) => {
  const { offers, log, night, stage, builder, over, presence } = src;

  const seenOfferIds = useRef<ReadonlySet<number> | null>(null);
  const seenLogLength = useRef(log.length);
  const seenPhase = useRef(`${night}:${stage}:${builder ?? ''}`);
  const seenPresence = useRef<Presence | null>(null);
  const everOnline = useRef(new Set<string>());

  const [alerts, setAlerts] = useState<readonly GameAlert[]>([]);

  useEffect(() => {
    const incoming = offers.filter((o) => o.to === me || (o.to === null && o.from !== me));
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

    const phase = `${night}:${stage}:${builder ?? ''}`;
    const phaseChanged = phase !== seenPhase.current && !over;
    seenPhase.current = phase;
    const phaseToast = phaseChanged ? phaseAlert({ offers, log, night, stage, builder, over, presence }, me) : null;
    if (phaseToast) fresh.push(phaseToast);

    for (const c of presenceChanges(seenPresence.current, presence, everOnline.current)) {
      if (c.id !== me) fresh.push({ id: `presence-${c.id}-${Date.now()}`, kind: c.online ? 'online' : 'offline', playerId: c.id });
    }
    seenPresence.current = presence;
    for (const [id, online] of Object.entries(presence)) if (online) everOnline.current.add(id);

    if (fresh.length === 0) return;
    playChime(phaseToast ? PHASE_NOTES : TRADE_NOTES);
    setAlerts((current) => [...current, ...fresh].slice(-MAX_ALERTS));
  }, [offers, log, night, stage, builder, over, presence, me]);

  useEffect(() => {
    if (alerts.length === 0) return undefined;
    const timer = setTimeout(() => setAlerts((current) => current.slice(1)), ALERT_MS);
    return () => clearTimeout(timer);
  }, [alerts]);

  const dismiss = (id: string) => setAlerts((current) => current.filter((a) => a.id !== id));

  return { alerts, dismiss };
};
