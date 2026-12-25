import { useState } from 'react';
import { CARGO_IDS, MAX_START, SHIPS, START_SUM, type CargoId } from '../../constants';
import { t } from '../../messages';
import { spendable, unmortgaged } from '../../rules/moneyLogic';
import { signed } from '@/lib';
import { previewBuy } from '../../rules/previewLogic';
import type { CloudportMoves, CloudportView, Stage } from '../../types';
import { Button, NumberStepper, Pressable } from '@/ui';

interface FormProps {
  readonly G: CloudportView;
  readonly me: string;
  readonly moves: CloudportMoves;
}

type AuctionProps = FormProps & {
  readonly stage: Extract<Stage, { kind: 'auction' }>;
  readonly names: Readonly<Record<string, string>>;
};

export const AuctionForm = ({ G, me, moves, stage, names }: AuctionProps) => {
  const [amount, setAmount] = useState(1);

  const floor = (stage.high?.amount ?? 0) + 1;
  const max = spendable({ cash: G.cash[me] ?? 0, unmortgaged: unmortgaged(G.myShares) });
  const value = Math.max(floor, Math.min(amount, max));

  return (
    <>
      <h3>{t('auction')}</h3>
      <p>{stage.high ? t('highBid', { n: stage.high.amount, name: names[stage.high.player] ?? stage.high.player }) : t('noBid')}</p>
      {stage.actor === me && (
        <div className="tb-row">
          <NumberStepper label={t('yourBid')} value={value} min={floor} max={Math.max(floor, max)}
            lessLabel={t('less')} moreLabel={t('more')} onChange={setAmount} />
          <Button variant="primary" data-hint="bid" disabled={value > max} onClick={() => moves.bid(value)}>{t('bid')}</Button>
          <Button data-hint="pass" onClick={() => moves.pass()}>{t('pass')}</Button>
        </div>
      )}
    </>
  );
};

export const BuyForm = ({ G, me, moves }: FormProps) => (
  <>
    <h3>{t('buyTitle')}</h3>
    <div className="tb-row">
      {CARGO_IDS.map((cargo) => {
        const preview = previewBuy(G.track, cargo);
        const price = -preview.cash;
        return (
          <span key={cargo} className="cp-buy">
            <Button data-hint="buy" disabled={G.bank[cargo] === 0 || price > (G.cash[me] ?? 0)} onClick={() => moves.buyShare(cargo)}>
              {t('buyCargo', { cargo: t(`cargo.${cargo}`), n: price })}
            </Button>
            <span className="cp-preview">{t('preview.line', { cash: signed(preview.cash), worth: signed(preview.netWorth) })}</span>
          </span>
        );
      })}
      <Button variant="primary" data-hint="skip" onClick={() => moves.buyShare(null)}>{t('skipBuy')}</Button>
    </div>
  </>
);

export const LoadForm = ({ moves }: Pick<FormProps, 'moves'>) => {
  const [picks, setPicks] = useState<{ cargo: CargoId; start: number }[]>([]);

  const sum = picks.reduce((total, p) => total + p.start, 0);
  const ready = picks.length === SHIPS && sum === START_SUM;
  const toggle = (cargo: CargoId) =>
    setPicks((cur) => {
      if (cur.some((p) => p.cargo === cargo)) return cur.filter((p) => p.cargo !== cargo);
      return cur.length < SHIPS ? [...cur, { cargo, start: 3 }] : cur;
    });

  return (
    <>
      <h3>{t('loadTitle')}</h3>
      <div className="tb-row" data-hint="cargo">
        {CARGO_IDS.map((cargo) => (
          <Pressable key={cargo} className={`cp-pick cp-${cargo}`} aria-pressed={picks.some((p) => p.cargo === cargo)}
            onClick={() => toggle(cargo)}>
            {t(`cargo.${cargo}`)}
          </Pressable>
        ))}
      </div>
      {picks.map((pick) => (
        <NumberStepper key={pick.cargo} label={t(`cargo.${pick.cargo}`)} value={pick.start} min={0} max={MAX_START}
          lessLabel={t('less')} moreLabel={t('more')}
          onChange={(start) => setPicks((cur) => cur.map((p) => (p.cargo === pick.cargo ? { ...p, start } : p)))} />
      ))}
      <p className="tb-muted">{t('loadHint', { n: sum })}</p>
      <Button variant="primary" data-hint="sail" disabled={!ready}
        onClick={() => moves.load(picks.map((p) => p.cargo), picks.map((p) => p.start))}>
        {t('sail')}
      </Button>
    </>
  );
};
