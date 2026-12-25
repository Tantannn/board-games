import { MARKET_MAX } from '../../constants';
import { previewBroker } from '../../rules/previewLogic';
import { ChoicePreviewLine } from './ChoicePreviewLine';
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

const drawBlockReason = (full: boolean, noBag: boolean): string | undefined => {
  if (full) return t('act.drawFull');
  return noBag ? t('act.drawEmpty') : undefined;
};

export const TurnActions = ({ G, me, moves, marketPick, onSpent }: TurnActionsProps) => {
  const brokers = (G.tableau[me] ?? []).filter((x) => x === 'broker').length;
  const full = G.market.length >= MARKET_MAX;
  const noBag = G.bagSize === 0;
  const drawBlock = drawBlockReason(full, noBag);

  const brokerPreview = previewBroker(G, me, marketPick);

  return (
    <section className="cv-panel cv-active">
      <h3>{t('act.title')}</h3>
      <div className="cv-row">
        <Button variant="primary" data-hint="draw" disabled={drawBlock !== undefined} title={drawBlock} onClick={() => moves.draw()}>
          {t('act.draw')}
        </Button>
        <Button data-hint="ring" onClick={() => moves.ringBell()}>
          {t('act.ring')}
        </Button>
        <Button data-hint="broker" disabled={marketPick.length === 0 || marketPick.length > brokers}
          onClick={() => { moves.useBroker([...marketPick]); onSpent(); }}>
          {t('act.broker', { n: marketPick.length })} ({brokers})
        </Button>
      </div>
      {brokerPreview && <ChoicePreviewLine preview={brokerPreview} />}
      {brokers > 0 && marketPick.length === 0 && <p className="cv-muted">{t('act.brokerHint')}</p>}
    </section>
  );
};
