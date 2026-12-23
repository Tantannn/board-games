import { VendorIcon } from '../cards/VendorIcon';
import { MARKET } from '../plots/marketLayout';
import { t } from '../messages';
import { Collapsible } from '@/ui';
import { chainsOf } from '../scoring/scoringLogic';
import type { Stall } from '../types';

interface EarningsPanelProps {
  readonly stalls: readonly Stall[];
  readonly me: string;
}

// "If the night ended now": my chains, what each pays, and the total.
export const EarningsPanel = ({ stalls, me }: EarningsPanelProps) => {
  const chains = chainsOf(stalls, MARKET.neighbours, me);
  const total = chains.reduce((sum, c) => sum + c.pay, 0);

  return (
    <Collapsible title={t('earnTitle')}>
      {chains.length === 0 ? (
        <p className="nm-muted">{t('earnNone')}</p>
      ) : (
        <ul className="nm-chains">
          {chains.map((c, i) => (
            <li key={`${c.vendor}-${i}`}>
              <VendorIcon vendor={c.vendor} /> {t(`vendor.${c.vendor}`)} {c.size}/{c.max}
              {c.complete && <span className="nm-badge">{t('earnComplete')}</span>}
              <strong className="nm-chain-pay">+{c.pay}</strong>
            </li>
          ))}
        </ul>
      )}
      <p><strong>{t('incomeTonight', { n: total })}</strong></p>
    </Collapsible>
  );
};
