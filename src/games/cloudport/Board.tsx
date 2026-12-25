import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { TRACK } from './constants';
import { t } from './messages';
import { unmortgaged } from './rules/moneyLogic';
import { progressOf } from './rules/progressLogic';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './sounds';
import { BoardMap } from './table/board/BoardMap';
import { ExchangePanel } from './table/board/ExchangePanel';
import { FleetPanel } from './table/board/FleetPanel';
import { ActionPanel } from './table/play/ActionPanel';
import { PlayersPanel } from './table/players/PlayersPanel';
import { SharesPanel } from './table/players/SharesPanel';
import { LogPanel } from './table/status/LogPanel';
import { RulesBody } from './table/status/RulesBody';
import type { CloudportMoves, CloudportResult, CloudportView } from './types';
import { seatAvatars, TableShell } from '@/ui';
import './board.css';

const asResult = (gameover: unknown): CloudportResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as CloudportResult)
    : null;

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<CloudportView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(G.stage.kind !== 'over' && G.stage.actor === playerID, 'turn');
  useSfxOnRise(ctx.gameover !== undefined, 'fanfare');

  const me = playerID ?? '';
  const names = displayNames(Object.keys(G.cash), matchData);
  const avatars = seatAvatars(Object.keys(G.cash), matchData);
  const status = seatStatus(Object.keys(G.cash), matchData);
  const progress = progressOf(G.track);
  const result = asResult(ctx.gameover);
  const seated = G.cash[me] !== undefined;
  const myTurn = G.stage.kind !== 'over' && G.stage.actor === me;
  const cash = myTurn && G.stage.kind === 'place' ? (G.cash[me] ?? 0) : null;
  const broke = cash === 0 && unmortgaged(G.myShares) === 0;
  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;
  // boardgame.io types moves loosely; the shape is fixed by game.ts.
  const moves = rawMoves as unknown as CloudportMoves;

  const actor = G.stage.kind === 'over' || winnerName !== null ? null : G.stage.actor;

  return (
    <div className="cp-root">
    <TableShell
      title={t('title')}
      status={winnerName === null
        ? <span>{t('run', { n: G.run })} · {progress.runsAtLeast === 0
          ? t('progressLast', { cargo: t(`cargo.${progress.leader}`) })
          : t('progress', { n: progress.runsAtLeast, cargo: t(`cargo.${progress.leader}`), price: TRACK[G.track[progress.leader]] ?? 0 })}</span>
        : <strong role="status">{t('gameOver', { name: winnerName })}</strong>}
      turn={actor === null ? null : {
        mine: actor === me,
        text: actor === me ? t('yourTurn') : t('turnOf', { name: names[actor] ?? actor }),
      }}
      hint={hintFor(G, me)}
        labels={{ rules: t('rules'), close: t('close'), mute: t('soundOn'), unmute: t('soundOff') }}
      rules={<RulesBody />}
      wide="left"
      left={(
        <>
          <BoardMap G={G} names={names} avatars={avatars} cash={cash} onPlace={(spot) => moves.placeSpot(spot)} />
          <FleetPanel G={G} names={names} avatars={avatars} cash={cash} broke={broke} onPlace={(ship) => moves.placeShip(ship)} />
        </>
      )}
      right={(
        <>
          <ActionPanel G={G} me={me} names={names} moves={moves} cash={cash} />
          {seated && <SharesPanel G={G} me={me} moves={moves} />}
          <ExchangePanel G={G} />
          <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} />
          <LogPanel log={G.log} names={names} />
        </>
      )}
    />
    </div>
  );
};
