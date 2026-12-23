import { stallSprite } from '../assets';
import { COMPLETE_PAYOUT, INCOMPLETE_PAYOUT, VENDOR_BLURB, VENDOR_TARGET } from '../constants';
import { MARKET } from '../market/marketLayout';
import { t } from '../messages';
import { chainPay, groupSizeAt } from '../scoring/scoringLogic';
import type { Stall } from '../types';

interface PlotInfoProps {
  readonly stalls: readonly Stall[];
  readonly plot: number | null;
  readonly names: Readonly<Record<string, string>>;
}

const NEXT_TIER_GAIN = (size: number, max: number): number =>
  size >= max ? 0 : chainPay(size + 1, max) - chainPay(size, max);

// Fixed-height strip under the map: what is on the plot I last hovered / tapped.
export const PlotInfo = ({ stalls, plot, names }: PlotInfoProps) => {
  const s = plot === null ? undefined : stalls[plot];

  return (
    <div className="nm-plotinfo" aria-live="polite">
      {plot === null || !s ? (
        <span className="nm-muted">{t('plotHint')}</span>
      ) : (
        <>
          <strong>{t('stallLabel', { n: plot + 1, block: MARKET.blockOf[plot] ?? '' })}</strong>
          <span>{s.owner === null ? t('plotFree') : t('plotOwner', { name: names[s.owner] ?? s.owner })}</span>
          {s.vendor ? <VendorLine stalls={stalls} plot={plot} vendor={s.vendor} /> : s.owner !== null && <span className="nm-muted">{t('plotEmpty')}</span>}
        </>
      )}
    </div>
  );
};

const VendorLine = ({ stalls, plot, vendor }: { stalls: readonly Stall[]; plot: number; vendor: NonNullable<Stall['vendor']> }) => {
  const max = VENDOR_TARGET[vendor];
  const size = groupSizeAt(stalls, MARKET.neighbours, plot);
  const pays = size >= max ? COMPLETE_PAYOUT[size] ?? 0 : INCOMPLETE_PAYOUT[size] ?? 0;
  return (
    <span>
      <img className="nm-plot-img" src={stallSprite(vendor)} alt="" /> <strong>{t(`vendor.${vendor}`)}</strong> · {VENDOR_BLURB[vendor]} ·{' '}
      {t('plotChain', { size, max, pays })}
      {size < max && ` ${t('plotNext', { gain: NEXT_TIER_GAIN(size, max) })}`}
    </span>
  );
};
