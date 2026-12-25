import type { CSSProperties } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { seatAvatars, TableShell } from '@/ui';
import { tableArt } from './assets';
import type { Disc } from './constants';
import { t } from './messages';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './sounds';
import { ActionPanel } from './table/play/ActionPanel';
import { HandPanel } from './table/play/HandPanel';
import { PlayersPanel } from './table/players/PlayersPanel';
import { LogPanel } from './table/status/LogPanel';
import { RulesBody } from './table/status/RulesBody';
import type { BloomMoves, BloomResult, BloomView, Stage } from './types';
import './board.css';

const asResult = (gameover: unknown): BloomResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as BloomResult)
    : null;

/** Whose input the table is waiting on right now. */
const needsPlayer = (s: Stage, me: string): boolean => {
  switch (s.kind) {
    case 'place': return s.pending.includes(me) && (me !== s.first || s.pending.length === 1);
    case 'turn':
    case 'bidding': return s.actor === me;
    case 'flip': return s.challenger === me;
    case 'discard':
    case 'chooseFirst': return s.who === me;
    case 'over': return false;
  }
};

const turnActor = (s: Stage): string | null => {
  switch (s.kind) {
    case 'over': return null;
    case 'place': return s.pending.length === 1 ? (s.pending[0] ?? null) : null;
    case 'turn':
    case 'bidding': return s.actor;
    case 'flip': return s.challenger;
    case 'discard':
    case 'chooseFirst': return s.who;
  }
};

const handPicker = (G: BloomView, me: string, moves: BloomMoves): ((kind: Disc) => void) | null => {
  const s = G.stage;
  if (!needsPlayer(s, me)) return null;
  if (s.kind === 'place' || s.kind === 'turn') return (kind) => moves.place(kind);
  if (s.kind === 'discard') return (kind) => moves.discard(kind);
  return null;
};

const tableProps = (): { className: string; style?: CSSProperties } => {
  const art = tableArt();
  return art ? { className: 'bt-root bt-root-art', style: { '--bt-table-art': `url(${art})` } } : { className: 'bt-root' };
};

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<BloomView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(needsPlayer(G.stage, playerID ?? ''), 'turn');
  useSfxOnRise(ctx.gameover !== undefined, 'fanfare');

  const me = playerID ?? '';
  const names = displayNames(G.order, matchData);
  const avatars = seatAvatars(G.order, matchData);
  const status = seatStatus(G.order, matchData);
  const result = asResult(ctx.gameover);
  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;
  const moves = rawMoves as unknown as BloomMoves;
  const seat = G.gardeners[me];
  const mineNow = needsPlayer(G.stage, me);
  const actor = winnerName === null ? turnActor(G.stage) : null;

  return (
    <div {...tableProps()}>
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
        wide="left"
        asideRight
        left={(
          <>
            <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} actor={actor} moves={moves} />
            <ActionPanel G={G} me={me} names={names} moves={moves} />
            {seat && !seat.out
              ? <HandPanel key={`${G.stage.kind}-${G.log.length}`} hand={seat.hand} onPick={handPicker(G, me, moves)} />
              : <p className="bt-banner">{seat ? t('eliminated') : t('spectating')}</p>}
          </>
        )}
        right={<LogPanel log={G.log} names={names} />}
      />
    </div>
  );
};
