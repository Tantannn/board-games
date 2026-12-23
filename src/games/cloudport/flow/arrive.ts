import { GATE } from '../constants';
import type { CloudportState, Ship } from '../types';

export const arrive = (G: CloudportState, ship: Ship, to: 'dock' | 'hangar'): void => {
  const berth = G.ships.filter((s) => s.status === to).length;
  ship.status = to;
  ship.berth = berth;
  G.log.push({ kind: 'arrive', cargo: ship.cargo, to, berth });
};

/** Moves a sailing airship; strictly past the Cloudgate docks it at once. */
export const advance = (G: CloudportState, ship: Ship, spaces: number): void => {
  ship.space += spaces;
  if (ship.space > GATE) arrive(G, ship, 'dock');
};
