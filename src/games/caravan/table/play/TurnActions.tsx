import { MARKET_MAX } from '../../constants';
import { t } from '../../messages';
import type { CaravanMoves, CaravanView } from '../../types';
import { Button } from '@/ui';

interface TurnActionsProps {
  readonly G: CaravanView;
  readonly me: string;
  readonly moves: CaravanMoves;
  readonly marketPick: readonly number[];
  readonly onSpent: () => void;
}

export const TurnActions = ({ G, me, moves, marketPick, onSpent }: TurnActionsProps) => {
  const brokers = (G.tableau[me] ?? []).filter((x) => x === 'broker').length;
  const full = G.market.length >= MARKET_MAX;
  const noBag = G.bagSize === 0;
  const drawBlock = full ? t('act.drawFull') : noBag ? t('act.drawEmpty') : undefined;

  return (
    <section className="cv-panel cv-active">
      <h3>{t('act.title')}</h3>
      <div className="cv-row">
        <Button variant="primary" disabled={drawBlock !== undefined} title={drawBlock} onClick={() => moves.draw()}>
          {t('act.draw')}
        </Button>
        <Button onClick={() => moves.ringBell()}>
          {t('act.ring')}
        </Button>
        <Button disabled={marketPick.length === 0 || marketPick.length > brokers}
          onClick={() => { moves.useBroker([...marketPick]); onSpent(); }}>
          {t('act.broker', { n: marketPick.length })} ({brokers})
        </Button>
      </div>
      {brokers > 0 && marketPick.length === 0 && <p className="cv-muted">{t('act.brokerHint')}</p>}
    </section>
  );
};
