import type { CSSProperties } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { seatAvatars, TableShell } from '@/ui';
import { tableArt } from './assets';
import { t } from './messages';
import { hintFor } from './table/hintLogic';
import { sfxFor } from './sounds';
import { PlayArea } from './table/play/PlayArea';
import { MyPanel } from './table/players/MyPanel';
import { DeckPanel } from './table/status/DeckPanel';
import { LogPanel } from './table/status/LogPanel';
import { RulesBody } from './table/status/RulesBody';
import type { LightMoves, LightView, PublicStage } from './types';
import './board.css';

/** Whether the table is waiting for this seat right now. */
const needsMe = (s: PublicStage, me: string | null): boolean => {
  if (me === null) return false;
  switch (s.kind) {
    case 'peek': return !s.ready.includes(me);
    case 'night': return s.power !== null;
    case 'vote': return s.myVote === null;
    case 'day':
    case 'over': return false;
  }
};

/** Changes whenever half-made choices must be dropped: a new stage, night step or power. */
const choiceKey = (s: PublicStage): string => (s.kind === 'night' ? `night-${s.step}-${s.power ?? ''}` : s.kind);

const rootProps = (night: boolean): { className: string; style?: CSSProperties } => {
  const art = tableArt();
  const className = `fl-root ${night ? 'fl-root-night' : ''}`;
  return art === null ? { className } : { className: `${className} fl-root-art`, style: { '--fl-table-art': `url(${art})` } };
};

export const Board = ({ G, moves: rawMoves, playerID, matchData }: BoardProps<LightView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(needsMe(G.stage, playerID ?? null), 'turn');

  const me = playerID ?? null;
  const mineNow = needsMe(G.stage, me);
  const names = displayNames(G.order, matchData);
  const moves = rawMoves as unknown as LightMoves;
  const night = G.stage.kind === 'night' ? G.stage : null;

  return (
    <div {...rootProps(night !== null)}>
      <TableShell
        title={t('title')}
        status={<span className="tb-muted">{t(`stage.${G.stage.kind}`)}</span>}
        turn={mineNow ? { mine: true, text: t('yourTurn') } : null}
        hint={hintFor(G, me)}
        labels={{ rules: t('rules'), close: t('close'), mute: t('soundOn'), unmute: t('soundOff') }}
        rules={<RulesBody />}
        wide="left"
        asideRight
        left={(
          <PlayArea key={choiceKey(G.stage)} G={G} me={me} names={names} avatars={seatAvatars(G.order, matchData)}
            status={seatStatus(G.order, matchData)} moves={moves}>
            {G.myDealt === null
              ? <p className="fl-banner">{t('spectating')}</p>
              : <MyPanel dealt={G.myDealt} notes={G.myNotes} names={names} />}
          </PlayArea>
        )}
        right={(
          <>
            <DeckPanel deck={G.deck} awake={night?.steps[night.step] ?? null} />
            <LogPanel log={G.log} names={names} />
          </>
        )}
      />
    </div>
  );
};
