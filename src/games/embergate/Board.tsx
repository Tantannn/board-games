import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { seatAvatars, TableShell } from '@/ui';
import { WIN_POWER } from './constants';
import { t } from './messages';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './sounds';
import { MapView } from './table/map/MapView';
import { CourtPanel } from './table/court/CourtPanel';
import { ActionPanel } from './table/play/ActionPanel';
import { HandPanel } from './table/play/HandPanel';
import { AmbitionPanel } from './table/players/AmbitionPanel';
import { PlayersPanel } from './table/players/PlayersPanel';
import { LogPanel } from './table/status/LogPanel';
import { RulesBody } from './table/status/RulesBody';
import type { EmbergateMoves, EmbergateResult, EmbergateView } from './types';
import './board.css';
import './theme.css';

const asResult = (gameover: unknown): EmbergateResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as EmbergateResult)
    : null;

const MAX_PICKS = 2;

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<EmbergateView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(G.phase !== 'over' && G.actor === playerID, 'turn');
  useSfxOnRise(ctx.gameover !== undefined, 'fanfare');

  const [picked, setPicked] = useState<string[]>([]);

  const me = playerID ?? '';
  const ids = Object.keys(G.p);
  const names = displayNames(ids, matchData);
  const avatars = seatAvatars(ids, matchData);
  const status = seatStatus(ids, matchData);
  const result = asResult(ctx.gameover);
  const seated = G.p[me] !== undefined;
  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;
  const moves = rawMoves as unknown as EmbergateMoves;
  const goal = WIN_POWER[ids.length as 2 | 3 | 4];
  const actor = G.phase === 'over' || winnerName !== null ? null : G.actor;

  const pick = (sys: string) => setPicked((list) => (list.includes(sys) ? list.filter((s) => s !== sys) : [...list, sys].slice(-MAX_PICKS)));

  return (
    <div className="eg-root">
    <TableShell
      title={t('title')}
      status={winnerName === null
        ? <span>{t('chapter', { n: G.chapter })} · {t('goal', { n: goal })}</span>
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
          <MapView G={G} names={names} picked={picked} onPick={pick} />
          {seated && <ActionPanel G={G} me={me} names={names} moves={moves} picked={picked} onClear={() => setPicked([])} />}
        </>
      )}
      right={(
        <>
          {seated && <HandPanel G={G} me={me} names={names} moves={moves} />}
          <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} />
          <AmbitionPanel G={G} names={names} />
          <CourtPanel G={G} names={names} />
          <LogPanel log={G.log} names={names} />
        </>
      )}
    />
    </div>
  );
};
