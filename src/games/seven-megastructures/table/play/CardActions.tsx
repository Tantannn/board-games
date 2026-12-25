import { useState } from 'react';
import { signed } from '@/lib';
import { Button, Select } from '@/ui';
import { t } from '../../messages';
import { neighborsOf } from '../../rules/cardLogic';
import { previewChoice } from '../../rules/previewLogic';
import { quoteFor, type Quote } from '../../rules/quoteLogic';
import type { Action, MegaMoves, MegaView } from '../../types';
import { costText } from '../cards/cardText';
import { cardOf, nextStage } from '../../rules/cardLogic';

interface CardActionsProps {
  readonly G: MegaView;
  readonly me: string;
  readonly card: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: MegaMoves;
}

const ACTIONS = ['build', 'stage', 'free', 'scrap'] as const satisfies readonly Action[];
const LABEL = { build: 'build', stage: 'buildStage', free: 'buildFree', scrap: 'scrap' } as const;


const priceOf = (G: MegaView, me: string, card: string, action: Action, quote: Quote): string => {
  if (!quote.ok) return t(`reason.${quote.reason}`);
  if (action === 'build') {
    const def = cardOf(card);
    return def.chainFrom.some((n) => (G.city[me] ?? []).some((c) => cardOf(c).name === n)) ? t('chained') : costText(def.cost);
  }
  if (action === 'stage') {
    const stage = nextStage(G, me);
    return stage ? costText(stage.cost) : '';
  }
  return '';
};

/** The actions for one selected card, with the cheapest payment plans when neighbors must be paid. */
export const CardActions = ({ G, me, card, names, moves }: CardActionsProps) => {
  const [plan, setPlan] = useState(0);

  const { left, right } = neighborsOf(G.seats, me);

  return (
    <div className="sm-actions">
      {ACTIONS.map((action) => {
        const quote = quoteFor(G, me, card, action);
        if (action === 'free' && !quote.ok && quote.reason === 'noFree') return null;
        const plans = quote.ok ? quote.plans : [];
        const pick = Math.min(plan, Math.max(0, plans.length - 1));
        const preview = quote.ok ? previewChoice(G, me, card, action, pick) : null;
        return (
          <div key={action} className="tb-row">
            <Button variant={action === 'scrap' ? 'secondary' : 'primary'} size="sm" data-hint="action" disabled={!quote.ok}
              onClick={() => moves.choose(card, action, pick)}>
              {t(LABEL[action])}
            </Button>
            <span className="tb-muted">{priceOf(G, me, card, action, quote)}</span>
            {preview && <span className="sm-preview">{t('preview.line', { prestige: signed(preview.prestige), credits: signed(preview.credits) })}</span>}
            {plans.length > 1 && (
              <Select aria-label={t('payPlan')} value={pick} onChange={(e) => setPlan(Number(e.target.value))}>
                {plans.map(([l, r], i) => (
                  <option key={`${l},${r}`} value={i}>
                    {t('pay', { left: l, leftName: names[left] ?? left, right: r, rightName: names[right] ?? right })}
                  </option>
                ))}
              </Select>
            )}
            {plans.length === 1 && (plans[0]?.[0] ?? 0) + (plans[0]?.[1] ?? 0) > 0 && (
              <span className="tb-muted">
                {t('pay', { left: plans[0]?.[0] ?? 0, leftName: names[left] ?? left, right: plans[0]?.[1] ?? 0, rightName: names[right] ?? right })}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
