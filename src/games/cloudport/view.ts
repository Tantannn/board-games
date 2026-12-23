import type { CloudportState, CloudportView } from './types';
import { unmortgaged } from './rules/moneyLogic';

/** Hides other players' cash and unmortgaged shares until the game ends. */
export const toView = (G: CloudportState, playerID: string | null): CloudportView => {
  const { cash, shares, ...rest } = G;
  const ids = Object.keys(shares);
  const over = G.stage.kind === 'over';
  return {
    ...rest,
    cash: Object.fromEntries(ids.map((id) => [id, over || id === playerID ? (cash[id] ?? 0) : null])),
    hiddenShares: Object.fromEntries(ids.map((id) => [id, unmortgaged(shares[id] ?? [])])),
    mortgaged: Object.fromEntries(ids.map((id) => [id, (shares[id] ?? []).filter((s) => s.mortgaged).map((s) => s.cargo)])),
    myShares: playerID === null ? [] : (shares[playerID] ?? []),
    allShares: over ? shares : null,
  };
};
