import { useState } from 'react';
import { Button, ConfirmBar, NumberStepper, useMark } from '@/ui';
import { bloomsUp, totalOnMats } from '../../rules/ruleLogic';
import { t } from '../../messages';
import type { BloomMoves, BloomView } from '../../types';

interface ActionPanelProps {
  readonly G: BloomView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: BloomMoves;
}

interface BidControlsProps {
  readonly min: number;
  readonly max: number;
  readonly label: string;
  readonly onBid: (n: number) => void;
  readonly onPass?: () => void;
}

const BidControls = ({ min, max, label, onBid, onPass }: BidControlsProps) => {
  const [wanted, setWanted] = useState(min);

  const n = Math.min(Math.max(wanted, min), max);
  return (
    <div className="bt-bid">
      <NumberStepper label={t('bid.amount')} value={n} min={min} max={max} onChange={setWanted}
        lessLabel={t('bid.less')} moreLabel={t('bid.more')} suffix={t('bid.of', { n: max })} />
      <Button variant="primary" data-hint="bid" disabled={min > max} onClick={() => onBid(n)}>{label}</Button>
      {onPass && <Button data-hint="pass" onClick={onPass}>{t('bid.pass')}</Button>}
    </div>
  );
};

const FirstPicker = ({ ids, who, onChoose }: { readonly ids: readonly string[]; readonly who: (id: string) => string; readonly onChoose: (id: string) => void }) => {
  const { mark, toggle, clear } = useMark<string>();

  return (
    <div className="bt-bid">
      {ids.map((id) => (
        <Button key={id} data-hint="first" variant={mark === id ? 'primary' : 'secondary'} aria-pressed={mark === id} onClick={() => toggle(id)}>{who(id)}</Button>
      ))}
      {mark !== null && (
        <ConfirmBar text={who(mark)} confirmLabel={t('markConfirm')} cancelLabel={t('markCancel')}
          onConfirm={() => { onChoose(mark); clear(); }} onCancel={clear} />
      )}
    </div>
  );
};

const Banner = ({ title, hint, me, children }: { title: string; hint?: string; me: boolean; children?: React.ReactNode }) => (
  <section className={`bt-banner ${me ? 'bt-banner-me' : ''}`} aria-live="polite" data-tour="actions">
    <h2>{title}</h2>
    {hint && <p>{hint}</p>}
    {children}
  </section>
);

export const ActionPanel = ({ G, me, names, moves }: ActionPanelProps) => {
  const s = G.stage;
  const who = (id: string): string => names[id] ?? id;
  const mine = G.gardeners[me];
  const total = totalOnMats(G);

  switch (s.kind) {
    case 'place': {
      if (!s.pending.includes(me)) return <Banner me={false} title={t('place.wait')} hint={t('place.waitHint', { n: s.pending.length })} />;
      if (me === s.first && s.pending.length > 1) {
        return <Banner me={false} title={t('place.firstWait')} hint={t('place.firstWaitHint', { name: who(s.first) })} />;
      }
      return <Banner me title={t('place.title')} hint={t('place.hint')} />;
    }
    case 'turn': {
      if (s.actor !== me) return <Banner me={false} title={t('turn.wait', { name: who(s.actor) })} hint={t('turn.table', { n: total })} />;
      const empty = (mine?.handCount ?? 0) === 0;
      return (
        <Banner me title={t('turn.title')} hint={empty ? t('turn.mustBid') : t('turn.hint')}>
          <BidControls min={1} max={total} label={t('bid.open')} onBid={(n) => moves.bid(n)} />
        </Banner>
      );
    }
    case 'bidding': {
      const head = t('bidding.high', { name: who(s.bidder), n: s.bid });
      if (s.actor !== me) return <Banner me={false} title={head} hint={t('bidding.wait', { name: who(s.actor) })} />;
      return (
        <Banner me title={head} hint={t('bidding.hint', { n: total })}>
          <BidControls min={s.bid + 1} max={total} label={t('bid.raise')} onBid={(n) => moves.bid(n)} onPass={() => moves.pass()} />
        </Banner>
      );
    }
    case 'flip': {
      const left = Math.max(0, s.bid - bloomsUp(G));
      const title = t('flip.title', { name: who(s.challenger), n: s.bid });
      if (s.challenger !== me) return <Banner me={false} title={title} hint={t('flip.left', { n: left })} />;
      const ownLeft = (mine?.stack ?? []).some((d) => !d.up);
      return <Banner me title={title} hint={ownLeft ? t('flip.own', { n: left }) : t('flip.others', { n: left })} />;
    }
    case 'discard':
      return s.who === me
        ? <Banner me title={t('discard.title')} hint={t('discard.hint')} />
        : <Banner me={false} title={t('discard.wait', { name: who(s.who) })} />;
    case 'chooseFirst':
      return s.who === me
        ? (
          <Banner me title={t('first.title')} hint={t('first.hint')}>
            <FirstPicker ids={G.order.filter((id) => G.gardeners[id]?.out === false)} who={who} onChoose={(id) => moves.chooseFirst(id)} />
          </Banner>
        )
        : <Banner me={false} title={t('first.wait', { name: who(s.who) })} />;
    case 'over':
      return <Banner me={false} title={t('gameOver', { name: who(s.winner) })} />;
  }
};
