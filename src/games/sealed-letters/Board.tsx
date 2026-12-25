import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { seatAvatars, TableShell } from '@/ui';
import { t } from './messages';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './sounds';
import { Arena } from './table/play/Arena';
import { PlayBar } from './table/play/PlayBar';
import { PlayPanel } from './table/play/PlayPanel';
import { usePlayChoice } from './table/play/usePlayChoice';
import { StewardPanel } from './table/play/StewardPanel';
import { OpponentsRow } from './table/players/OpponentsRow';
import { RulesBody } from './table/status/RulesBody';
import type { SealedMoves, SealedResult, SealedView } from './types';
import './board.css';

const asResult = (gameover: unknown): SealedResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as SealedResult)
    : null;

const isMyStage = (s: SealedView['stage'], me: string): boolean =>
  (s.kind === 'turn' || s.kind === 'chancellor') && s.actor === me;

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<SealedView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(isMyStage(G.stage, playerID ?? ''), 'turn');
  useSfxOnRise(ctx.gameover !== undefined, 'fanfare');
  const choice = usePlayChoice(G, playerID ?? '');

  const me = playerID ?? '';
  const stage = G.stage;
  const mineNow = isMyStage(stage, me);
  const names = displayNames(G.order, matchData);
  const avatars = seatAvatars(G.order, matchData);
  const status = seatStatus(G.order, matchData);
  const result = asResult(ctx.gameover);
  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;
  const moves = rawMoves as unknown as SealedMoves;
  const seated = G.seats[me] !== undefined;
  const actor = winnerName === null && (stage.kind === 'turn' || stage.kind === 'chancellor') ? stage.actor : null;
  const myDiscards = G.seats[me]?.discards ?? [];

  return (
    <div className="sl-root">
      <TableShell
        title={t('title')}
        status={winnerName === null
          ? <span className="tb-muted">{t('subtitle')}</span>
          : <strong role="status">{t('gameOver', { name: winnerName })}</strong>}
        turn={actor === null ? null : {
          mine: mineNow,
          text: mineNow ? t('yourTurn') : t('turnOf', { name: names[actor] ?? actor }),
        }}
        hint={hintFor(G, me)}
        labels={{ rules: t('rules'), close: t('close'), mute: t('soundOn'), unmute: t('soundOff') }}
        rules={<RulesBody />}
        left={(
          <>
            <OpponentsRow G={G} me={me} names={names} avatars={avatars} status={status} actor={actor}
              pick={choice.choosing && !choice.noOne ? { ids: choice.targets.filter((id) => id !== me), chosen: choice.target, onPick: choice.toggleTarget } : undefined} />
            <Arena G={G} me={me} names={names} moves={moves}><PlayBar me={me} names={names} moves={moves} choice={choice} edition={G.edition} /></Arena>
            {seated && stage.kind === 'chancellor' && stage.actor === me && <StewardPanel G={G} moves={moves} played={myDiscards} />}
            {seated && !(stage.kind === 'chancellor' && stage.actor === me) && <PlayPanel G={G} me={me} choice={choice} />}
          </>
        )}
        right={null}
      />
    </div>
  );
};
