import { useEffect, useRef, useState } from 'react';
import { InspectContext, InspectDialog, type InspectTarget } from './table/cards/inspect';
import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise, useWhen } from '@/lib';
import { sfxFor } from './sounds';
import type { StarholdResult } from './game';
import { t } from './messages';
import { BuildPanel } from './table/play/BuildPanel';
import { hintFor } from './table/hintLogic';
import { DraftPanel } from './table/play/DraftPanel';
import { LogPanel } from './table/log/LogPanel';
import { PlayersPanel } from './table/players/PlayersPanel';
import { RulesDialog } from './table/status/RulesDialog';
import { ScorePanel } from './table/players/ScorePanel';
import { SectorActions } from './table/play/SectorActions';
import { SectorCard } from './table/cards/SectorCard';
import { liveScores } from './scoring/liveScoreLogic';
import { StatusBar } from './table/status/StatusBar';
import { ToastStack } from './table/log/ToastStack';
import { useToasts } from './table/log/useToasts';
import { TurnPanel } from './table/play/TurnPanel';
import { HOLO_MAX_MARKS, ROLE } from './constants';
import type { StarholdMoves, StarholdView } from './types';
import './board.css';
import './theme.css';
import { Button, NextStep, seatAvatars } from '@/ui';

const asResult = (gameover: unknown): StarholdResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as StarholdResult)
    : null;

/** A player who left gets no turn chime. */
const isTurnOf = ({ stage, left }: StarholdView, id: string | null): boolean =>
  stage.kind === 'turn' && stage.actor === id && !left.includes(stage.actor);

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<StarholdView>) => {
  const { current, waiting, dismiss } = useToasts(G.log);

  useLogSfx(G.log, sfxFor);
  useSfxOnRise(asResult(ctx.gameover) === null && isTurnOf(G, playerID), 'turn');
  useSfxOnRise(asResult(ctx.gameover) !== null, 'fanfare');
  useWhen(playerID !== null && !G.clockStarted && G.phaseEndsAt !== null,
    () => (rawMoves as unknown as StarholdMoves).startClock());

  const rules = useRef<HTMLDialogElement>(null);

  const [selected, setSelected] = useState<number[]>([]);
  const [stationPick, setStationPick] = useState<number[]>([]);
  const [inspected, setInspected] = useState<InspectTarget | null>(null);

  // boardgame.io types moves loosely; the shape is fixed by game.ts.
  const moves = rawMoves as unknown as StarholdMoves;
  const me = playerID ?? '';
  const names = displayNames(Object.keys(G.players), matchData);
  const avatars = seatAvatars(Object.keys(G.players), matchData);
  const status = seatStatus(Object.keys(G.players), matchData, G.left);
  const result = asResult(ctx.gameover);
  const seated = G.players[me] !== undefined;
  const scores = seated && result === null ? liveScores(G, me) : null;
  const iLeft = G.left.includes(me);
  const playing = seated && result === null && !iLeft;
  const stage = G.stage;
  const myTurn = playing && stage.kind === 'turn' && stage.actor === me ? stage : null;
  const waitingFor = stage.kind === 'turn' && myTurn === null ? stage.actor : null;

  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;

  // One card at a time, except where several are needed: Smuggler's Cove payment and the Data Broker redraw.
  const multiPick = myTurn?.call === ROLE.dataBroker || G.hand[selected[0] ?? -1] === 'smugglersCove';
  const toggle = (i: number) => setSelected((cur) => {
    if (cur.includes(i)) return cur[0] === i && G.hand[i] === 'smugglersCove' ? [] : cur.filter((x) => x !== i);
    return multiPick ? [...cur, i] : [i];
  });

  const pickStation = (index: number) => setStationPick((cur) => {
    if (myTurn?.call === ROLE.envoy) return cur[0] === index ? [] : [index];
    return cur.includes(index) ? cur.filter((x) => x !== index) : [...cur, index].slice(-HOLO_MAX_MARKS);
  });

  const sectorAction = (player: string, index: number) =>
    myTurn && !myTurn.turn.gatherOnly ? (
      <SectorActions G={G} me={me} turn={myTurn} player={player} index={index} stationPick={stationPick}
        onPick={pickStation} moves={moves} />
    ) : null;

  const paused = playing && G.myHijack !== null && G.reveals[G.myHijack] === undefined ? G.myHijack : null;
  const owesTribute = playing && G.tribute !== null && G.tribute.payer === me ? G.tribute : null;


  // After quitting, go straight back to the main menu.
  useEffect(() => {
    if (iLeft) window.location.assign('/');
  }, [iLeft]);

  return (
    <InspectContext.Provider value={setInspected}>
    <div className="sh-root">
      <StatusBar G={G} me={me} names={names} winnerName={winnerName} onRules={() => rules.current?.showModal()}
        onQuit={playing ? () => moves.quit() : undefined}
        onTimeUp={playing ? () => moves.timeUp() : undefined} />
      <NextStep hint={hintFor(G, me)} />
      <ToastStack toast={current} waiting={waiting} names={names} onDismiss={dismiss} />
      <RulesDialog ref={rules} />
      <main className="sh-main">
        <div className="sh-table">
          {result && <ScorePanel result={result} names={names} />}
          <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} scores={scores} renderSectorAction={sectorAction} />
        {seated && (
          <section className="sh-panel" data-tour="hand">
            <h3>{t('yourHand')} <span className="sh-muted">{G.myRoles.length > 0 ? G.myRoles.map((r) => t(`role.${r}`)).join(', ') : ''}</span></h3>
            <div className="sh-cards sh-hand" data-hint="hand">
              {G.hand.length === 0 && <span className="sh-muted">{t('handEmpty')}</span>}
              {G.hand.map((c, i) => (
                <SectorCard key={`${c}-${i}`} id={c} selected={selected.includes(i)} onClick={() => toggle(i)} />
              ))}
            </div>
          </section>
        )}
        </div>
        <aside className="sh-side" data-tour="actions">
          {playing && <DraftPanel G={G} me={me} names={names} moves={moves} />}
          {owesTribute && (
            <section className="sh-panel sh-active sh-tribute">
              <h3>{t('tributeTitle')}</h3>
              <p>{t('tributeText', { name: names[owesTribute.to] ?? owesTribute.to })}</p>
              <div className="sh-row">
                <Button variant="primary" data-hint="tribute" disabled={(G.players[me]?.credits ?? 0) < 1} onClick={() => moves.payTribute('credit', 0)}>
                  {t('tributePayCredit')}
                </Button>
                <Button data-hint="tribute" disabled={selected[0] === undefined}
                  onClick={() => { moves.payTribute('card', selected[0] ?? 0); setSelected([]); }}>
                  {t('tributePayCard')}
                </Button>
              </div>
            </section>
          )}
          {myTurn && (
            <TurnPanel G={G} me={me} call={myTurn.call} turn={myTurn.turn} names={names} selected={selected} stationPick={stationPick}
              moves={moves} onSpent={() => { setSelected([]); setStationPick([]); }} />
          )}
          {playing && waitingFor !== null && <p className="sh-panel">{t('waiting', { name: names[waitingFor] ?? waitingFor })}</p>}
          {paused !== null && <p className="sh-panel">{t('hijackWait', { role: t(`role.${paused}`) })}</p>}
          {iLeft && (
            <section className="sh-panel">
              <p>{t('youLeft')}</p>
              <a className="sh-link" href="/">{t('backHome')}</a>
            </section>
          )}
          {playing && <BuildPanel G={G} me={me} selected={selected} moves={moves} onSpent={() => setSelected([])} />}
          <LogPanel log={G.log} names={names} />
        </aside>
      </main>
      <InspectDialog target={inspected} onClose={() => setInspected(null)} />
    </div>
    </InspectContext.Provider>
  );
};
