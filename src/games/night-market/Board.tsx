import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { OffersList } from './trading/OffersList';
import { StallGrid } from './market/StallGrid';
import { TradePanel } from './trading/TradePanel';
import { VendorChips } from './VendorChips';
import { emptyDraft, toggleStall } from './trading/draftLogic';
import { NIGHTS } from './constants';
import type { MarketStage, NightMarketMoves, NightMarketState } from './types';
import './board.css';

const STAGE_LABEL = { trade: 'Trading', place: 'Opening stalls' } as const satisfies Record<MarketStage, string>;
const DONE_LABEL = { trade: 'Done trading', place: 'Done placing' } as const satisfies Record<MarketStage, string>;

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<NightMarketState>) => {
  const [draft, setDraft] = useState(emptyDraft);
  const [pickedVendorAt, setPickedVendorAt] = useState<number | null>(null);

  // boardgame.io types moves loosely; the shape is fixed by game.ts.
  const moves = rawMoves as unknown as NightMarketMoves;
  const names: Record<string, string> = Object.fromEntries(
    Object.keys(G.players).map((id) => [id, matchData?.find((m) => String(m.id) === id)?.name ?? `P${id}`]),
  );
  const me = playerID ?? '';
  const mine = G.players[me];
  const highlighted = new Set(G.stage === 'trade' ? [...draft.give.stalls, ...draft.get.stalls] : []);
  const ranked = Object.entries(G.players).sort(([, a], [, b]) => b.coins - a.coins);

  const handleStallClick = (i: number) => {
    const s = G.stalls[i];
    if (!s || !mine || s.vendor) return;
    if (G.stage === 'place') {
      const v = pickedVendorAt === null ? undefined : mine.vendors[pickedVendorAt];
      if (s.owner !== me || !v) return;
      moves.placeVendor(i, v);
      setPickedVendorAt(null);
      return;
    }
    if (s.owner === me) setDraft({ ...draft, give: toggleStall(draft.give, i) });
    else if (s.owner !== null && s.owner === draft.to) setDraft({ ...draft, get: toggleStall(draft.get, i) });
  };

  const sendOffer = () => {
    moves.proposeTrade(draft.to, draft.give, draft.get);
    setDraft(emptyDraft());
  };

  return (
    <div className="nm-root">
      <header className="nm-header">
        <h2>Night Market</h2>
        <span>
          {ctx.gameover
            ? `Game over: ${names[String(ctx.gameover.winner)]} wins!`
            : `Night ${G.night}/${NIGHTS} · ${STAGE_LABEL[G.stage]}`}
        </span>
      </header>

      <div className="nm-layout">
        <StallGrid stalls={G.stalls} highlighted={highlighted} onStallClick={handleStallClick} />

        <aside className="nm-side">
          <section className="nm-panel">
            <h3>Players</h3>
            {ranked.map(([id, p]) => (
              <div key={id} className={`nm-player nm-owner-${id}`}>
                {names[id]}: {p.coins} coins {G.ready.includes(id) ? '✓' : ''}
              </div>
            ))}
          </section>

          {mine && !ctx.gameover && (
            <section className="nm-panel">
              <h3>Your vendors</h3>
              {G.stage === 'place' && <p className="nm-muted">Pick a vendor, then click your empty stall.</p>}
              <VendorChips
                vendors={mine.vendors}
                selectedAt={pickedVendorAt}
                onPick={G.stage === 'place' ? setPickedVendorAt : undefined}
              />
              <button type="button" className="nm-primary" onClick={() => moves.toggleReady()}>
                {G.ready.includes(me) ? 'Not ready' : DONE_LABEL[G.stage]}
              </button>
            </section>
          )}

          {mine && G.stage === 'trade' && !ctx.gameover && (
            <>
              <OffersList offers={G.offers} me={me} names={names}
                onRespond={(id, ok) => moves.respondOffer(id, ok)} onCancel={(id) => moves.cancelOffer(id)} />
              <TradePanel G={G} me={me} names={names} draft={draft} onChange={setDraft} onSend={sendOffer} />
            </>
          )}

          <section className="nm-panel nm-log">
            <h3>Log</h3>
            {G.log.slice(-6).map((line, k) => <p key={k}>{line}</p>)}
          </section>
        </aside>
      </div>
    </div>
  );
};
