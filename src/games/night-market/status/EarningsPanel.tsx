import { VENDOR_ICON } from '../constants';
import { MARKET } from '../market/marketLayout';
import { t } from '../messages';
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
    <section className="nm-panel">
      <h3>{t('earnTitle')}</h3>
      {chains.length === 0 ? (
        <p className="nm-muted">{t('earnNone')}</p>
      ) : (
        <ul className="nm-chains">
          {chains.map((c, i) => (
            <li key={`${c.vendor}-${i}`}>
              <span aria-hidden="true">{VENDOR_ICON[c.vendor]}</span> {t(`vendor.${c.vendor}`)} {c.size}/{c.max}
              {c.complete && <span className="nm-badge">{t('earnComplete')}</span>}
              <strong className="nm-chain-pay">+{c.pay}</strong>
            </li>
          ))}
        </ul>
      )}
      <p><strong>{t('incomeTonight', { n: total })}</strong></p>
    </section>
  );
};
