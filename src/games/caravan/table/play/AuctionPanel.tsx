import { previewBid } from '../../rules/previewLogic';
import { ChoicePreviewLine } from './ChoicePreviewLine';
import { t } from '../../messages';
import type { CaravanMoves, CaravanView, Stage } from '../../types';
import { Button } from '@/ui';

interface AuctionPanelProps {
  readonly G: CaravanView;
  readonly auction: Extract<Stage, { kind: 'auction' }>;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: CaravanMoves;
  readonly sealPick: number | null;
  readonly onSpent: () => void;
}

export const AuctionPanel = ({ G, auction, me, names, moves, sealPick, onSpent }: AuctionPanelProps) => {
  const bidder = auction.order[auction.step] ?? '';
  const mine = bidder === me;
  const highSeal = auction.high?.seal ?? 0;
  const forced = auction.voluntary && auction.high === null && auction.trigger === me;
  const name = (id: string) => names[id] ?? id;
  const valid = sealPick !== null && sealPick > highSeal;

  return (
    <section className={`cv-panel ${mine ? 'cv-active' : ''}`}>
      <h3>{t('bid.title')}</h3>
      <p>{auction.high ? t('bid.state', { seal: auction.high.seal, name: name(auction.high.player) }) : t('bid.none')}</p>
      {!mine && <p className="cv-muted">{t('bid.wait', { name: name(bidder) })}</p>}
      {mine && (
        <>
          <p>{forced ? t('bid.forced') : t('bid.turn', { high: highSeal })}</p>
          {sealPick !== null && valid && <ChoicePreviewLine preview={previewBid(G, me, sealPick)} />}
          <div className="cv-row">
            <Button variant="primary" data-hint="bid" disabled={!valid}
              onClick={() => { if (sealPick !== null) { moves.bid(sealPick); onSpent(); } }}>
              {sealPick === null ? t('bid.pick') : t('bid.confirm', { n: sealPick })}
            </Button>
            <Button data-hint="pass" disabled={forced} onClick={() => { moves.pass(); onSpent(); }}>{t('bid.pass')}</Button>
          </div>
        </>
      )}
    </section>
  );
};
