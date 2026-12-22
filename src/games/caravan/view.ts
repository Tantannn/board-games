import type { CaravanState, CaravanView } from './types';

const LOG_KEEP = 80;

/** Strips the bag, and other players' facedown Seals (counts only). */
export const toView = (G: CaravanState, playerID: string | null): CaravanView => {
  const { bag, seals, log, ...rest } = G;
  const ids = Object.keys(seals);
  return {
    ...rest,
    log: log.slice(-LOG_KEEP),
    bagSize: bag.length,
    up: Object.fromEntries(ids.map((id) => [id, seals[id]?.up ?? []])),
    downCount: Object.fromEntries(ids.map((id) => [id, seals[id]?.down.length ?? 0])),
    myDown: playerID === null ? [] : (seals[playerID]?.down ?? []),
  };
};
