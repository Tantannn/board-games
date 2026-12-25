import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { seatAvatars, TableShell } from '@/ui';
import { t } from './messages';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './sounds';
import { ActionPanel } from './table/play/ActionPanel';
import { DeclarePanel } from './table/play/DeclarePanel';
import { HousePanel } from './table/players/HousePanel';
import { PlayersPanel } from './table/players/PlayersPanel';
import { LogPanel } from './table/status/LogPanel';
import { RulesBody } from './table/status/RulesBody';
import type { CrownMoves, CrownResult, CrownView, Stage } from './types';
import './board.css';

const asResult = (gameover: unknown): CrownResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as CrownResult)
    : null;

/** Whose input the table is waiting on right now (any of several in a window). */
const needsPlayer = (s: Stage, me: string): boolean => {
  switch (s.kind) {
    case 'declare': return s.actor === me;
    case 'challengeAction':
    case 'block':
    case 'challengeBlock': return s.pending.includes(me);
    case 'lose': return s.who === me;
    case 'exchange': return s.actor === me;
    case 'over': return false;
  }
};

const turnActor = (s: Stage): string | null => {
  switch (s.kind) {
    case 'over': return null;
    case 'lose': return s.who;
    default: return s.actor;
  }
};

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<CrownView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(needsPlayer(G.stage, playerID ?? ''), 'turn');
  useSfxOnRise(ctx.gameover !== undefined, 'fanfare');

  const me = playerID ?? '';
  const names = displayNames(G.order, matchData);
  const avatars = seatAvatars(G.order, matchData);
  const status = seatStatus(G.order, matchData);
  const result = asResult(ctx.gameover);
  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;
  const moves = rawMoves as unknown as CrownMoves;
  const seated = G.nobles[me] !== undefined;
  const mineNow = needsPlayer(G.stage, me);
  const actor = winnerName === null ? turnActor(G.stage) : null;

  return (
    <div className="cd-root">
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
            <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} actor={actor} />
            <section className="cd-arena" data-tour="actions">
              <div className="cd-props" data-tour="status">
                <span className="cd-prop"><small>{t('treasuryLabel')}</small><b>🪙 {G.treasury}</b></span>
                <span className="cd-prop"><small>{t('deckLabel')}</small><b>🂠 {G.deckSize}</b></span>
              </div>
              <ActionPanel G={G} me={me} names={names} moves={moves} />
            </section>
            {seated
              ? (
                <HousePanel G={G} me={me} name={names[me] ?? me} active={mineNow}>
                  {G.stage.kind === 'declare' && mineNow && <DeclarePanel G={G} me={me} names={names} moves={moves} />}
                </HousePanel>
              )
              : <p className="cd-banner">{t('spectating')}</p>}
          </>
        )}
        right={<LogPanel log={G.log} names={names} />}
      />
    </div>
  );
};
