import { t } from '../../messages';
import { Money } from '../Money';
import type { ReliquaryMoves, ReliquaryView, Stage } from '../../types';
import { AmountControl } from './AmountControl';
import { ArtifactCard } from './ArtifactCard';
import { Button } from '@/ui';
import { previewBid } from '../../rules/previewLogic';
import { relicsValueNow } from '../../rules/standingsLogic';

interface ControlProps {
  readonly G: ReliquaryView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: ReliquaryMoves;
}

type LiveStage = Exclude<Stage, { kind: 'over' | 'play' | 'pairing' }>;

const HELP = { open: 'help.open', single: 'help.single', sealed: 'help.sealed', price: 'help.fixed', offer: 'help.fixed' } as const;

const Controls = ({ G, me, names, moves, stage }: ControlProps & { readonly stage: LiveStage }) => {
  const cash = G.cash[me] ?? 0;
  const lotValue = relicsValueNow(stage.kind === 'price' ? [] : stage.cards, G.board, G.played);
  const bidPreview = (key: 'previewBid' | 'previewBuy') => (amount: number): string => {
    const p = previewBid(cash, amount, lotValue);
    return t(key, { cash: p.cashAfter, value: lotValue, net: p.net >= 0 ? `+${p.net}` : `${p.net}` });
  };
  const waitFor = (id: string) => <p className="tb-muted">{t('waiting', { name: names[id] ?? id })}</p>;
  const raise = (floor: number) => (
    <AmountControl key={floor} label={t('yourBid')} action={t('bid')} min={floor} max={cash} onSubmit={moves.bid} preview={bidPreview('previewBid')} />
  );
  const highLine = (high: { player: string; amount: number } | null) =>
    <p>{high ? <>{t('highBid', { name: names[high.player] ?? high.player })} <Money n={high.amount} /></> : t('noBid')}</p>;

  switch (stage.kind) {
    case 'open':
      return (
        <>
          {highLine(stage.high)}
          {stage.high?.player === me && <p className="tb-muted">{t('leading')}</p>}
          {stage.high?.player !== me && (
            <div className="tb-row">
              {raise((stage.high?.amount ?? 0) + 1)}
              {stage.passed.includes(me)
                ? <span className="tb-muted">{t('passed')}</span>
                : <Button data-hint="pass" onClick={() => moves.pass()}>{t('pass')}</Button>}
            </div>
          )}
        </>
      );
    case 'single':
      return (
        <>
          {highLine(stage.high)}
          {stage.queue[0] === me ? (
            <div className="tb-row">
              {raise((stage.high?.amount ?? 0) + 1)}
              <Button data-hint="pass" onClick={() => moves.pass()}>{t('pass')}</Button>
            </div>
          ) : waitFor(stage.queue[0] ?? stage.seller)}
        </>
      );
    case 'sealed':
      return stage.waiting.includes(me)
        ? <div className="tb-row"><AmountControl label={t('yourBid')} action={t('seal')} min={0} max={cash} onSubmit={moves.bid} preview={bidPreview('previewBid')} /></div>
        : <p className="tb-muted">{t('sealedSent')} <Money n={G.myBid ?? 0} /> {t('sealedWait')}</p>;
    case 'price':
      return stage.seller === me
        ? <div className="tb-row"><AmountControl label={t('askPrice')} action={t('setPrice')} min={0} max={cash} onSubmit={moves.setPrice} /></div>
        : waitFor(stage.seller);
    case 'offer':
      return (
        <>
          <p>{t('price')} <Money n={stage.price} /></p>
          {stage.queue[0] === me ? (
            <div className="tb-row">
              <Button variant="primary" data-hint="buy" disabled={cash < stage.price} onClick={() => moves.buy()}>{t('buy')}</Button>
              <Button data-hint="pass" onClick={() => moves.pass()}>{t('pass')}</Button>
            </div>
          ) : waitFor(stage.queue[0] ?? stage.seller)}
        </>
      );
  }
};

export const AuctionPanel = (props: ControlProps) => {
  const { G, me, names, moves } = props;

  const { stage } = G;

  if (stage.kind === 'over') return null;

  if (stage.kind === 'play') {
    return (
      <section data-tour="auction" className={`tb-panel ${stage.actor === me ? 'tb-active' : ''}`}>
        <p>{stage.actor === me ? t('playPrompt') : t('waiting', { name: names[stage.actor] ?? stage.actor })}</p>
      </section>
    );
  }

  const cards = stage.kind === 'pairing' ? [stage.card] : stage.cards;

  return (
    <section data-tour="auction" className="tb-panel tb-active">
      <h3>{t('lot', { name: names[stage.seller] ?? stage.seller })}</h3>
      <div className="tb-row">{cards.map((c) => <ArtifactCard key={c} card={c} onPick={null} />)}</div>
      <p className="tb-muted">{t(stage.kind === 'pairing' ? 'help.paired' : HELP[stage.kind])}</p>
      {stage.kind !== 'pairing' && <Controls {...props} stage={stage} />}
      {stage.kind === 'pairing' && stage.queue[0] !== me && (
        <p className="tb-muted">{t('waiting', { name: names[stage.queue[0] ?? ''] ?? '' })}</p>
      )}
      {stage.kind === 'pairing' && stage.queue[0] === me && (
        <div className="tb-row">
          <span>{t('pairPrompt')}</span>
          <Button data-hint="pass" onClick={() => moves.pair(null)}>{t('pairPass')}</Button>
        </div>
      )}
    </section>
  );
};
