import { BERTH_PAY, CARGOS, CLAIMS, DOCK_IDS, HANGAR_IDS, TRACK, type SpotId } from '../constants';
import { charge, shareValue } from '../rules/moneyLogic';
import type { CloudportState, PayReason } from '../types';
import { arrive } from './arrive';

const pay = (G: CloudportState, id: string, amount: number, reason: PayReason): void => {
  G.cash[id] = (G.cash[id] ?? 0) + amount;
  G.log.push({ kind: 'pay', player: id, amount, reason });
};

const payCargo = (G: CloudportState): void => {
  const corsairs = [G.spots.captain, G.spots.mate].filter((id) => id !== null);
  for (const ship of G.ships.filter((s) => s.plundered || s.status === 'dock')) {
    const takers = ship.plundered ? corsairs : ship.crew.filter((id) => id !== null);
    const each = Math.floor(CARGOS[ship.cargo].payout / takers.length);
    takers.forEach((id) => pay(G, id, each, ship.plundered ? 'corsair' : 'crew'));
  }
};

const payBerths = (G: CloudportState, spots: readonly SpotId[], status: 'dock' | 'hangar'): void => {
  for (const ship of G.ships.filter((s) => s.status === status)) {
    const berth = ship.berth ?? 0;
    const spot = spots[berth];
    const owner = spot ? G.spots[spot] : null;
    if (owner !== null) pay(G, owner, BERTH_PAY[berth] ?? 0, status);
  }
};

/** End of a Sky-Run: late arrivals, claims, payouts, exchange. */
export const settle = (G: CloudportState): void => {
  // Still sailing: on the Cloudgate with no corsairs docks safely, anything short crashes.
  for (const ship of G.ships.filter((s) => s.status === 'sailing')) {
    arrive(G, ship, ship.space >= 13 ? 'dock' : 'hangar');
  }
  const underwriter = G.spots.underwriter;
  const owed = CLAIMS[G.ships.filter((s) => s.status === 'hangar').length] ?? 0;
  if (underwriter !== null && owed > 0) {
    const paid = charge(G, underwriter, owed);
    G.log.push({ kind: 'pay', player: underwriter, amount: -paid, reason: 'claim' });
  }
  payCargo(G);
  payBerths(G, DOCK_IDS, 'dock');
  payBerths(G, HANGAR_IDS, 'hangar');
  for (const ship of G.ships.filter((s) => s.status === 'dock')) {
    G.track[ship.cargo] = Math.min(TRACK.length - 1, G.track[ship.cargo] + 1);
    G.log.push({ kind: 'rise', cargo: ship.cargo, value: shareValue(G.track, ship.cargo) });
  }
};
