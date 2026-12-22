import type { CaravanState, CaravanView } from './types';

/** Strips the bag, and other players' facedown Seals (counts only). */
export const toView = (G: CaravanState, playerID: string | null): CaravanView => {
  const { bag, seals, ...rest } = G;
  const ids = Object.keys(seals);
  return {
    ...rest,
    bagSize: bag.length,
    up: Object.fromEntries(ids.map((id) => [id, seals[id]?.up ?? []])),
    downCount: Object.fromEntries(ids.map((id) => [id, seals[id]?.down.length ?? 0])),
    myDown: playerID === null ? [] : (seals[playerID]?.down ?? []),
  };
};
