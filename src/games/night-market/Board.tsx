import { useState } from 'react';
import { useLogSfx, useSfxOnRise } from '@/lib';
import { sfxFor } from './sounds';
import { AlertToasts } from './alerts/AlertToasts';
import { useGameAlerts } from './alerts/useGameAlerts';
import type { BoardProps } from 'boardgame.io/react';
import { OffersList } from './trading/OffersList';
import { StallGrid } from './market/StallGrid';
import { ZoomableBoard } from './market/ZoomableBoard';
import { TradePanel } from './trading/TradePanel';

import { VendorCards } from './cards/VendorCards';
import { emptyDraft, toggleStall } from './trading/draftLogic';
import { t } from './messages';
import { LogPanel } from './status/LogPanel';
import { PlayersPanel } from './status/PlayersPanel';
import { StatusBar } from './status/StatusBar';
import { SupplyPanel } from './status/SupplyPanel';
import { TonightPanel } from './status/TonightPanel';
import { presenceFromMatch } from './session/presenceLogic';
import { useReadyIntent } from './useReadyIntent';
import type { NightMarketMoves, NightMarketState, Stall, VendorType } from './types';
import './board.css';
import { Button } from '@/ui';

// gameover comes from game.ts endIf: { winners: string[] }.
const winnersText = (gameover: unknown, names: Readonly<Record<string, string>>): string => {
  const ids = typeof gameover === 'object' && gameover !== null && 'winners' in gameover && Array.isArray(gameover.winners)
    ? gameover.winners.map(String)
    : [];
  return ids.map((id) => names[id] ?? id).join(' & ');
};

export const Board = ({ G, ctx, moves: rawMoves, playerID, matchData }: BoardProps<NightMarketState>) => {
  const { alerts, dismiss } = useGameAlerts({
    offers: G.offers, log: G.log, night: G.night, stage: G.stage, over: Boolean(ctx.gameover),
    presence: presenceFromMatch(matchData),
  },
    playerID ?? '',
  );

  useLogSfx(G.log, sfxFor);
  useSfxOnRise(Boolean(ctx.gameover), 'fanfare');

  const [draft, setDraft] = useState(emptyDraft);
  const [pickedVendor, setPickedVendor] = useState<VendorType | null>(null);

  // boardgame.io types moves loosely; the shape is fixed by game.ts.
  const moves = rawMoves as unknown as NightMarketMoves;
  const ready = useReadyIntent(G.ready.includes(playerID ?? ''), `${G.night}:${G.stage}`, (r) => moves.setReady(r));
  const names: Record<string, string> = Object.fromEntries(
    Object.keys(G.players).map((id) => [id, matchData?.find((m) => String(m.id) === id)?.name ?? `P${id}`]),
  );
  const me = playerID ?? '';
  const mine = G.players[me];
  const highlighted = new Set(G.stage === 'trade' ? [...draft.give.stalls, ...draft.get.stalls] : []);
  const fresh = new Set(G.lastDraw[me]?.stalls ?? []);
  const winnerName = ctx.gameover ? winnersText(ctx.gameover, names) : null;
  const presence = presenceFromMatch(matchData);
  const iLeft = G.left.includes(me);
  const playing = mine !== undefined && winnerName === null && !iLeft;
  const myStalls = G.stalls.filter((s) => s.owner === me);
  const undoable = new Set(G.stage === 'place' ? G.placedTonight.filter((i) => G.stalls[i]?.owner === me) : []);

  const handlePlaceClick = (i: number, s: Stall, hand: readonly VendorType[]) => {
    if (s.owner !== me) return;
    if (s.vendor !== null) {
      if (undoable.has(i)) moves.takeBackVendor(i);
      return;
    }
    if (pickedVendor === null || !hand.includes(pickedVendor)) return;
    moves.placeVendor(i, pickedVendor);
    // Keep the card selected while more copies remain, for fast placing.
    if (hand.filter((v) => v === pickedVendor).length <= 1) setPickedVendor(null);
  };

  const handleStallClick = (i: number) => {
    const s = G.stalls[i];
    if (!s || !mine) return;
    if (G.stage === 'place') {
      handlePlaceClick(i, s, mine.vendors);
      return;
    }
    if (s.vendor) return;
    if (s.owner === me) setDraft({ ...draft, give: toggleStall(draft.give, i) });
    else if (s.owner !== null && s.owner === draft.to) setDraft({ ...draft, get: toggleStall(draft.get, i) });
  };

  const sendOffer = () => {
    moves.proposeTrade(draft.to, draft.give, draft.get);
    setDraft(emptyDraft());
  };

  return (
    <div className="nm-root">
      <StatusBar night={G.night} stage={G.stage} winnerName={winnerName} endsAt={G.phaseEndsAt}
        timerMode={G.timer.mode} onTimeUp={playing ? () => moves.timeUp() : undefined}
        onQuit={playing ? () => moves.quit() : undefined} />
      <AlertToasts alerts={alerts} names={names} onDismiss={dismiss} />

      <main className="nm-main">
        <ZoomableBoard>
          <StallGrid stalls={G.stalls} highlighted={highlighted} fresh={fresh} undoable={undoable} names={names}
            onStallClick={handleStallClick} />
        </ZoomableBoard>

        <aside className="nm-side">
          {playing && (
            <section className={`nm-panel nm-hand ${G.ready.includes(me) ? '' : 'nm-waiting'}`}>
              <h3>{t('yourHand')}</h3>
              <p className="nm-muted">
                {t('handStats', {
                  stalls: myStalls.length,
                  empty: myStalls.filter((s) => s.vendor === null).length,
                  vendors: mine.vendors.length,
                })}
              </p>
              {G.stage === 'place' && <p className="nm-muted">{t('placeHint')}</p>}
              <VendorCards
                vendors={mine.vendors}
                selected={pickedVendor}
                emptyText={t('handEmpty')}
                onPick={G.stage === 'place' ? setPickedVendor : undefined}
              />
              <Button variant="primary" onClick={() => ready.request(!ready.wantsReady)}>
                {ready.wantsReady ? t('notReady') : t(`done.${G.stage}`)}
              </Button>
            </section>
          )}

          {playing && G.stage === 'trade' && (
            <>
              <TonightPanel draw={G.lastDraw[me]} />
              <OffersList offers={G.offers} me={me} names={names}
                onRespond={(id, ok) => moves.respondOffer(id, ok)} onCancel={(id) => moves.cancelOffer(id)} />
              <TradePanel G={G} me={me} names={names} draft={draft} onChange={setDraft} onSend={sendOffer} />
            </>
          )}

          {iLeft && (
            <section className="nm-panel">
              <p>{t('youLeft')}</p>
              <a className="nm-link" href="/">{t('backHome')}</a>
            </section>
          )}
          <PlayersPanel G={G} me={me} names={names} presence={presence}
            onTradeWith={playing && G.stage === 'trade' ? (id) => setDraft({ ...emptyDraft(), to: id }) : undefined} />
          <SupplyPanel G={G} />
          <LogPanel log={G.log} names={names} />
        </aside>
      </main>
    </div>
  );
};
