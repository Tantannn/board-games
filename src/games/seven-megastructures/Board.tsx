import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { seatAvatars, TableShell } from '@/ui';
import { t } from './messages';
import { hasSeventh, neighborsOf } from './rules/cardLogic';
import { turnsLeft } from './rules/progressLogic';
import { scoreAll } from './rules/scoreLogic';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './table/sounds';
import { HandPanel } from './table/play/HandPanel';
import { RevivePanel } from './table/play/RevivePanel';
import { PlayersPanel } from './table/players/PlayersPanel';
import { SectorPanel } from './table/sector/SectorPanel';
import { LogPanel } from './table/status/LogPanel';
import { RulesBody } from './table/status/RulesBody';
import { LiveScores } from './table/status/LiveScores';
import { ScoreTable } from './table/status/ScoreTable';
import type { MegaMoves, MegaResult, MegaView } from './types';
import './board.css';

const asResult = (gameover: unknown): MegaResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as MegaResult)
    : null;

const bannerText = (over: boolean, reviving: boolean, needsPick: boolean): string | null => {
  if (over) return null;
  if (reviving) return t('reviveTurn');
  return needsPick ? t('pickCard') : t('waitOthers');
};

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<MegaView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(ctx.gameover !== undefined, 'fanfare');

  const me = playerID ?? '';
  const names = displayNames(G.seats, matchData);
  const avatars = seatAvatars(G.seats, matchData);
  const status = seatStatus(G.seats, matchData);
  const result = asResult(ctx.gameover);
  const seated = G.seats.includes(me);
  const reviving = G.reviving.includes(me);
  const moves = rawMoves as unknown as MegaMoves;
  const near = seated ? neighborsOf(G.seats, me) : null;
  const needsPick = seated && G.phase === 'play' && !reviving && G.myHand.length > 0 && G.myChoice === null;
  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;

  useSfxOnRise(needsPick, 'turn');

  const banner = bannerText(result !== null, reviving, needsPick);

  return (
    <div className="sm-root">
      <TableShell
        title={t('title')}
        status={winnerName === null
          ? <span data-tour="status">{t('epochTurn', { epoch: G.epoch, turn: G.turn })} · {t('turnsLeft', { n: turnsLeft(G.epoch, G.turn, G.seats.some((id) => hasSeventh(G, id))) })}</span>
          : <strong role="status">{t('gameOver', { name: winnerName })}</strong>}
        turn={banner === null ? null : { mine: needsPick || reviving, text: banner }}
        hint={hintFor(G, me)}
        labels={{ rules: t('rules'), close: t('close'), mute: t('soundOn'), unmute: t('soundOff') }}
        rules={<RulesBody />}
        left={(
          <>
            {result && <ScoreTable result={result} names={names} />}
            {!result && <LiveScores scores={scoreAll(G)} names={names} me={me} />}
            {seated && reviving && <RevivePanel G={G} me={me} moves={moves} />}
            {seated && !reviving && !result && <HandPanel G={G} me={me} names={names} moves={moves} />}
            {seated && <SectorPanel G={G} owner={me} name={names[me] ?? me} />}
          </>
        )}
        right={(
          <>
            <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} />
            {near && [near.left, near.right].filter((id, i, all) => all.indexOf(id) === i).map((id) => (
              <SectorPanel key={id} G={G} owner={id} name={names[id] ?? id} tag={id === near.left ? t('left') : t('right')} defaultOpen={false} />
            ))}
            <LogPanel log={G.log} names={names} />
          </>
        )}
      />
    </div>
  );
};
