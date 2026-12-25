import { useState } from 'react';
import { useLogSfx, useSfxOnRise, useWhen } from '@/lib';
import { sfxFor } from './sounds';
import { AlertToasts } from './session/AlertToasts';
import { useGameAlerts } from './session/useGameAlerts';
import type { BoardProps } from 'boardgame.io/react';
import { ClaimPanel } from './plots/ClaimPanel';
import { DrawPanel } from './plots/DrawPanel';
import { scheduleFor } from './constants';
import { DealsList } from './trading/DealsList';
import { GroupDealPanel } from './trading/GroupDealPanel';
import { OffersList } from './trading/offers/OffersList';
import { StallGrid } from './plots/StallGrid';
import { ZoomableBoard } from './plots/ZoomableBoard';
import { TradePanel } from './trading/TradePanel';

import { VendorCards } from './cards/VendorCards';
import { emptyDraft, OPEN, toggleStall, type TradeDraft } from './trading/draftLogic';
import { t } from './messages';
import { LogPanel } from './status/LogPanel';
import { LiveStandings } from './panels/LiveStandings';
import { PlacePreview } from './plots/PlacePreview';
import { PlayersPanel } from './panels/PlayersPanel';
import { EarningsPanel } from './panels/EarningsPanel';
import { PlotInfo } from './status/PlotInfo';
import { StatusBar } from './status/StatusBar';
import { emptyPlotsOf, hintFor } from './status/hintLogic';
import { SupplyPanel } from './panels/SupplyPanel';
import { TonightPanel } from './panels/TonightPanel';
import { presenceFromMatch } from './session/presenceLogic';
import { useReadyIntent, useResend } from './useReadyIntent';
import type { DealLeg, NightMarketMoves, NightMarketView, VendorType } from './types';
import './board.css';
import { Button, NextStep, seatAvatars } from '@/ui';

// gameover comes from game.ts endIf: { winners: string[] }.
const winnersText = (gameover: unknown, names: Readonly<Record<string, string>>): string => {
  const ids = typeof gameover === 'object' && gameover !== null && 'winners' in gameover && Array.isArray(gameover.winners)
    ? gameover.winners.map(String)
    : [];
  return ids.map((id) => names[id] ?? id).join(' & ');
};

const builderOf = (G: NightMarketView): string | null => {
  if (G.stage === 'place') return G.placeOrder[G.placing] ?? null;
  if (G.stage === 'draw') return G.drawOrder[G.drawing] ?? null;
  return null;
};

const highlightedPlots = (G: NightMarketView, claiming: boolean, plotPicks: readonly number[], draft: TradeDraft, legs: readonly DealLeg[]): number[] => {
  if (G.stage === 'trade') return [...draft.give.stalls, ...draft.get.stalls, ...legs.flatMap((l) => l.give.stalls)];
  return claiming ? [...plotPicks] : [];
};

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<NightMarketView>) => {
  useLogSfx(G.log, sfxFor);
  useSfxOnRise(Boolean(ctx.gameover), 'fanfare');
  useWhen(playerID !== null && !G.clockStarted && G.phaseEndsAt !== null,
    () => (rawMoves as unknown as NightMarketMoves).startClock());

  const [draft, setDraft] = useState(emptyDraft);
  const [pickedVendor, setPickedVendor] = useState<VendorType | null>(null);
  const [plotPicks, setPlotPicks] = useState<number[]>([]);
  const [legs, setLegs] = useState<DealLeg[]>([]);
  const [activeLeg, setActiveLeg] = useState(0);
  const [inspect, setInspect] = useState<number | null>(null);
  // Resent until the server shows my picks (a simultaneous move from another player can be dropped).
  const [sentPicks, setSentPicks] = useState<number[] | null>(null);
  const [drawSentFor, setDrawSentFor] = useState<string | null>(null);

  const builder = builderOf(G);
  const myBuildTurnId = G.stage === 'place' ? builder : null;
  const { alerts, dismiss } = useGameAlerts({
    offers: G.offers, log: G.log, night: G.night, stage: G.stage, builder, over: Boolean(ctx.gameover),
    presence: presenceFromMatch(matchData),
  },
    playerID ?? '',
  );

  // boardgame.io types moves loosely; the shape is fixed by game.ts.
  const moves = rawMoves as unknown as NightMarketMoves;
  const ready = useReadyIntent(G.ready.includes(playerID ?? ''), `${G.night}:${G.stage}`, (r) => moves.setReady(r));
  const names: Record<string, string> = Object.fromEntries(
    Object.keys(G.players).map((id) => [id, matchData?.find((m) => String(m.id) === id)?.name ?? `P${id}`]),
  );
  const me = playerID ?? '';
  const mine = G.players[me];
  const claiming = G.stage === 'claim' && G.myPicks === null;
  const highlighted = new Set(highlightedPlots(G, claiming, plotPicks, draft, legs));
  const candidates = new Set(claiming ? G.myDealt : []);
  const fresh = new Set(G.stage === 'claim' ? [] : (G.lastDraw[me]?.stalls ?? []));
  const avatars = seatAvatars(Object.keys(G.players), matchData);
  const winnerName = ctx.gameover ? winnersText(ctx.gameover, names) : null;
  const presence = presenceFromMatch(matchData);
  const iLeft = G.left.includes(me);
  const playing = mine !== undefined && winnerName === null && !iLeft;
  const myStalls = G.stalls.filter((s) => s.owner === me);
  const myBuildTurn = playing && myBuildTurnId === me;

  const open = new Set(myBuildTurn && pickedVendor !== null ? emptyPlotsOf(G.stalls, me) : []);

  const togglePlot = (i: number) => setPlotPicks((cur) => {
    if (cur.includes(i)) return cur.filter((x) => x !== i);
    return cur.length >= G.keepCount ? cur : [...cur, i];
  });

  const drawKey = `${G.night}:${G.drawing}`;

  useResend(sentPicks !== null && G.stage === 'claim' && G.myPicks === null, () => {
    if (sentPicks) moves.keepPlots(sentPicks);
  });
  // Same for drawing: resend my draw until the server moves on to the next drawer.
  useResend(G.stage === 'draw' && drawSentFor === drawKey && G.drawOrder[G.drawing] === playerID, () => moves.drawTiles());

  const confirmPlots = () => {
    moves.keepPlots(plotPicks);
    setSentPicks(plotPicks);
    setPlotPicks([]);
  };

  const handleStallClick = (i: number) => {
    const s = G.stalls[i];
    if (!s || !mine) return;
    if (claiming) {
      if (G.myDealt.includes(i)) togglePlot(i);
      return;
    }
    if (G.stage === 'place') {
      if (!myBuildTurn || s.owner !== me || s.vendor !== null || pickedVendor === null || !mine.vendors.includes(pickedVendor)) return;
      moves.placeVendor(i, pickedVendor);
      // Keep the tile selected while more copies remain, for fast placing.
      if (mine.vendors.filter((v) => v === pickedVendor).length <= 1) setPickedVendor(null);
      return;
    }
    if (G.stage !== 'trade') return;
    const leg = legs[activeLeg];
    if (leg && s.owner === leg.from && legs.length > 0 && draft.to === null) {
      setLegs(legs.map((l, k) => (k === activeLeg ? { ...l, give: toggleStall(l.give, i) } : l)));
      return;
    }
    if (s.owner === me) setDraft({ ...draft, give: toggleStall(draft.give, i) });
    else if (s.owner !== null && s.owner === draft.to && draft.to !== OPEN) setDraft({ ...draft, get: toggleStall(draft.get, i) });
  };

  const sendOffer = () => {
    moves.proposeTrade(draft.to === OPEN ? null : draft.to, draft.give, draft.get);
    setDraft(emptyDraft());
  };

  return (
    <div className="nm-root">
      <StatusBar night={G.night} stage={G.stage} winnerName={winnerName} endsAt={G.phaseEndsAt}
        timerMode={G.timer.mode} onTimeUp={playing ? () => moves.timeUp() : undefined}
        onQuit={playing ? () => moves.quit() : undefined} />
      <NextStep hint={hintFor(G, me)} />
      <AlertToasts alerts={alerts} names={names} onDismiss={dismiss} />

      <main className="nm-main">
        <div className="nm-map-col" data-tour="board">
        <ZoomableBoard>
          <StallGrid stalls={G.stalls} highlighted={highlighted} fresh={fresh} candidates={candidates} open={open} names={names}
            onStallClick={handleStallClick} onStallInspect={setInspect} />
        </ZoomableBoard>
        <PlotInfo stalls={G.stalls} plot={inspect} names={names} />
        </div>

        <aside className="nm-side" data-tour="side">
          {playing && G.stage === 'claim' && (
            <ClaimPanel G={G} names={names} picks={plotPicks} onToggle={togglePlot} onConfirm={confirmPlots} />
          )}

          {playing && G.stage === 'draw' && (
            <DrawPanel G={G} me={me} names={names} tiles={scheduleFor(ctx.numPlayers, G.night).tiles} onDraw={() => {
              setDrawSentFor(drawKey);
              moves.drawTiles();
            }} />
          )}

          {playing && G.stage !== 'claim' && G.stage !== 'draw' && (
            <section className={`nm-panel nm-hand ${G.stage === 'trade' && !G.ready.includes(me) ? 'nm-waiting' : ''} ${myBuildTurn ? 'nm-waiting' : ''}`} data-tour="hand">
              <h3>{t('yourHand')}</h3>
              <p className="nm-muted">
                {t('handStats', {
                  stalls: myStalls.length,
                  empty: myStalls.filter((s) => s.vendor === null).length,
                  vendors: mine.vendors.length,
                })}
              </p>
              {G.stage === 'place' && (
                <p className="nm-muted">
                  {myBuildTurn ? t('placeHint') : t('buildWait', { name: names[builder ?? ''] ?? '' })}
                </p>
              )}
              {myBuildTurn && pickedVendor !== null && <PlacePreview stalls={G.stalls} me={me} vendor={pickedVendor} />}
              <VendorCards
                vendors={mine.vendors}
                selected={pickedVendor}
                emptyText={t('handEmpty')}
                onPick={myBuildTurn ? setPickedVendor : undefined}
              />
              {G.stage === 'trade' && (
                <Button variant="primary" data-hint="done" onClick={() => ready.request(!ready.wantsReady)}>
                  {ready.wantsReady ? t('notReady') : t('done.trade')}
                </Button>
              )}
              {myBuildTurn && <Button variant="primary" data-hint="donePlacing" onClick={() => moves.finishPlacing()}>{t('done.place')}</Button>}
            </section>
          )}

          {playing && G.stage === 'trade' && (
            <>
              <TonightPanel draw={G.lastDraw[me]} />
              <OffersList offers={G.offers} me={me} myCoins={mine.coins ?? 0} stalls={G.stalls} names={names}
                onRespond={(id, ok) => moves.respondOffer(id, ok)} onCancel={(id) => moves.cancelOffer(id)} />
              <DealsList deals={G.deals} me={me} myCoins={mine.coins ?? 0} names={names}
                onRespond={(id, ok) => moves.respondDeal(id, ok)} onCancel={(id) => moves.cancelOffer(id)} />
              <GroupDealPanel G={G} me={me} names={names} legs={legs} active={activeLeg} onChange={setLegs}
                onActive={setActiveLeg} onSend={() => { moves.proposeDeal(legs); setLegs([]); }} />
              <TradePanel G={G} me={me} names={names} draft={draft} onChange={setDraft} onSend={sendOffer} />
            </>
          )}

          {iLeft && (
            <section className="nm-panel">
              <p>{t('youLeft')}</p>
              <a className="nm-link" href="/">{t('backHome')}</a>
            </section>
          )}
          {playing && G.stage !== 'claim' && G.stage !== 'draw' && <EarningsPanel stalls={G.stalls} me={me} />}
          <LiveStandings G={G} me={me} names={names} over={winnerName !== null} />
          <PlayersPanel G={G} me={me} names={names} avatars={avatars} presence={presence} over={winnerName !== null}
            onTradeWith={playing && G.stage === 'trade' ? (id) => setDraft({ ...emptyDraft(), to: id }) : undefined} />
          <SupplyPanel G={G} />
          <LogPanel log={G.log} names={names} />
        </aside>
      </main>
    </div>
  );
};
