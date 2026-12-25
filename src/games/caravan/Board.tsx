import { NextStep, seatAvatars } from '@/ui';
import { useRef, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { displayNames, seatStatus, useLogSfx, useSfxOnRise } from '@/lib';
import { sfxFor } from './sounds';
import { t } from './messages';
import { hintFor } from './table/hintLogic';
import { MarketPanel } from './table/market/MarketPanel';
import { AuctionPanel } from './table/play/AuctionPanel';
import { SealRack } from './table/play/SealRack';
import { SetbackPanel } from './table/play/SetbackPanel';
import { TurnActions } from './table/play/TurnActions';
import { PlayersPanel } from './table/players/PlayersPanel';
import { ScorePreview } from './table/players/ScorePreview';
import { lastReport, ScorePanel } from './table/players/ScorePanel';
import { LogPanel } from './table/status/LogPanel';
import { RulesDialog } from './table/status/RulesDialog';
import { StatusBar } from './table/status/StatusBar';
import type { CaravanMoves, CaravanResult, CaravanView } from './types';
import './board.css';

const asResult = (gameover: unknown): CaravanResult | null =>
  typeof gameover === 'object' && gameover !== null && 'winners' in gameover && 'scores' in gameover
    ? (gameover as CaravanResult)
    : null;

const needsPlayer = ({ stage }: CaravanView, id: string | null): boolean => {
  if (stage.kind === 'auction') return stage.order[stage.step] === id;
  return (stage.kind === 'turn' || stage.kind === 'setback') && stage.actor === id;
};

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<CaravanView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(needsPlayer(G, playerID), 'turn');
  useSfxOnRise(asResult(ctx.gameover) !== null, 'fanfare');

  const rules = useRef<HTMLDialogElement>(null);

  const [sealPick, setSealPick] = useState<number | null>(null);
  const [marketPick, setMarketPick] = useState<number[]>([]);
  const [discardPicks, setDiscardPicks] = useState<number[]>([]);

  // boardgame.io types moves loosely; the shape is fixed by game.ts.
  const moves = rawMoves as unknown as CaravanMoves;
  const me = playerID ?? '';
  const names = displayNames(Object.keys(G.score), matchData);
  const avatars = seatAvatars(Object.keys(G.score), matchData);
  const status = seatStatus(Object.keys(G.score), matchData);
  const result = asResult(ctx.gameover);
  const seated = G.score[me] !== undefined;
  const stage = G.stage;
  const myTurn = seated && stage.kind === 'turn' && stage.actor === me;
  const bidding = seated && stage.kind === 'auction' && stage.order[stage.step] === me;
  const report = lastReport(G);

  const clear = () => { setSealPick(null); setMarketPick([]); setDiscardPicks([]); };
  const toggleDiscard = (i: number) =>
    setDiscardPicks((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  const winnerName = result ? result.winners.map((id) => names[id] ?? id).join(' & ') : null;

  return (
    <div className="cv-root">
      <StatusBar G={G} me={me} names={names} winnerName={winnerName} onRules={() => rules.current?.showModal()} />
      <NextStep hint={hintFor(G, me)} />
      <RulesDialog ref={rules} />
      <main className="cv-main">
        <div className="cv-col">
          <MarketPanel G={G} me={me} picked={marketPick}
            onPick={myTurn ? (i) => setMarketPick((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i])) : null} />
          {report && (stage.kind === 'over' || report.season === G.season - 1) && (
            <ScorePanel report={report} final={stage.kind === 'over'} names={names} />
          )}
        </div>
        <div className="cv-col">
          {myTurn && <TurnActions G={G} me={me} moves={moves} marketPick={marketPick} onSpent={clear} />}
          {stage.kind === 'auction' && (
            <AuctionPanel G={G} auction={stage} me={me} names={names} moves={moves} sealPick={sealPick} onSpent={clear} />
          )}
          {stage.kind === 'setback' && (
            <SetbackPanel G={G} stage={stage} me={me} names={names} moves={moves} picks={discardPicks}
              onToggle={toggleDiscard} onSpent={clear} />
          )}
          {seated && stage.kind === 'turn' && !myTurn && result === null && (
            <p className="cv-panel">{t('waiting', { name: names[stage.actor] ?? stage.actor })}</p>
          )}
          {seated && (
            <SealRack G={G} me={me} selected={sealPick}
              onPick={bidding ? (n) => setSealPick((cur) => (cur === n ? null : n)) : null} />
          )}
          <PlayersPanel G={G} me={me} names={names} avatars={avatars} status={status} />
          {stage.kind !== 'over' && <ScorePreview G={G} names={names} me={me} />}
          <LogPanel log={G.log} names={names} />
        </div>
      </main>
    </div>
  );
};
