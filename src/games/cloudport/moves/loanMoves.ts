import { INVALID_MOVE } from 'boardgame.io/core';
import { MORTGAGE_LOAN, MORTGAGE_REDEEM } from '../constants';
import { collectBid } from '../flow/payBid';
import { mortgageShare, spendable, walletOf } from '../rules/moneyLogic';
import { isIndex, serverMove, type MoveFn } from './guards';

const mortgage: MoveFn = ({ G, playerID }, index) => {
  if (G.stage.kind === 'over' || !isIndex(index, G.shares[playerID]?.length ?? 0)) return INVALID_MOVE;
  if (!mortgageShare(G, playerID, index)) return INVALID_MOVE;
  if (G.stage.kind === 'pay' && G.stage.actor === playerID) collectBid(G, playerID, G.stage.price);
};

const redeem: MoveFn = ({ G, playerID }, index) => {
  if (G.stage.kind === 'over' || !isIndex(index, G.shares[playerID]?.length ?? 0)) return INVALID_MOVE;
  const share = G.shares[playerID]?.[index];
  if (!share?.mortgaged || (G.cash[playerID] ?? 0) < MORTGAGE_REDEEM) return INVALID_MOVE;
  // A standing high bid, or one being paid off, must stay payable.
  if (G.stage.kind === 'pay' && G.stage.actor === playerID) return INVALID_MOVE;
  const standing = G.stage.kind === 'auction' && G.stage.high?.player === playerID ? G.stage.high.amount : 0;
  if (spendable(walletOf(G, playerID)) - (MORTGAGE_REDEEM - MORTGAGE_LOAN) < standing) return INVALID_MOVE;
  share.mortgaged = false;
  G.cash[playerID] = (G.cash[playerID] ?? 0) - MORTGAGE_REDEEM;
  G.log.push({ kind: 'redeem', player: playerID, cargo: share.cargo });
};

export const loanMoves = {
  mortgage: serverMove(mortgage),
  redeem: serverMove(redeem),
};
