import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { t } from './messages';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './sounds';
import { AuctionPanel } from './table/auction/AuctionPanel';
import { HandPanel } from './table/auction/HandPanel';
import { RulesBody } from './table/RulesBody';
import { Standings } from './table/standings/Standings';
import { auctionsLeftMax, conclavesLeft } from './rules/progressLogic';
import { LogPanel } from './table/standings/LogPanel';
import { PlayersPanel } from './table/standings/PlayersPanel';
import { ValuationBoard } from './table/standings/ValuationBoard';
import type { ReliquaryMoves, ReliquaryResult, ReliquaryView, Stage } from './types';
import { seatAvatars, TableShell } from '@/ui';
import './board.css';

const asResult = (gameover: unknown): ReliquaryResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as ReliquaryResult)
    : null;

/** The one player everybody is waiting on; null when several may act. */
const actorOf = (stage: Stage): string | null => {
  switch (stage.kind) {
    case 'play': return stage.actor;
    case 'price': return stage.seller;
    case 'pairing':
    case 'single':
    case 'offer': return stage.queue[0] ?? null;
    case 'open':
    case 'sealed':
    case 'over': return null;
  }
};

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<ReliquaryView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(actorOf(G.stage) === playerID, 'turn');
  useSfxOnRise(ctx.gameover !== undefined, 'fanfare');

  const me = playerID ?? '';
  const names = displayNames(Object.keys(G.cash), matchData);
  const avatars = seatAvatars(Object.keys(G.cash), matchData);
  const status = seatStatus(Object.keys(G.cash), matchData);
  const result = asResult(ctx.gameover);
  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;
  const actor = actorOf(G.stage);
  const everyone = G.stage.kind === 'open' || G.stage.kind === 'sealed';
  const turnText = actor === me ? t('yourTurn') : t('turnOf', { name: names[actor ?? ''] ?? '' });
  // boardgame.io types moves loosely; the shape is fixed by game.ts.
  const moves = rawMoves as unknown as ReliquaryMoves;

  return (
    <div className="rq-root">
      <TableShell
        title={t('title')}
        status={winnerName === null ? (
          <>
            <span>{t('conclave', { n: G.conclave })}</span>
            <span>{t('left', { n: conclavesLeft(G.conclave) })}</span>
            <span className="tb-muted">{t('auctionsMax', { n: auctionsLeftMax(G.handCounts, G.deckSize) })}</span>
            <span className="tb-muted">{t('deck', { n: G.deckSize })}</span>
          </>
        ) : <strong role="status">{t('gameOver', { name: winnerName })}</strong>}
        turn={winnerName !== null ? null : { mine: actor === me || everyone, text: everyone ? t('everyone') : turnText }}
        hint={hintFor(G, me)}
        labels={{ rules: t('rules'), close: t('close'), mute: t('soundOn'), unmute: t('soundOff') }}
        rules={<RulesBody />}
        wide="right"
        left={(
          <>
            <AuctionPanel G={G} me={me} names={names} moves={moves} />
            {G.cash[me] !== undefined && <HandPanel key={`${G.stage.kind}-${G.myHand.length}`} G={G} me={me} moves={moves} />}
          </>
        )}
        right={(
          <>
            <Standings G={G} me={me} names={names} />
            <ValuationBoard G={G} />
            <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} />
            <LogPanel log={G.log} names={names} />
          </>
        )}
      />
    </div>
  );
};
