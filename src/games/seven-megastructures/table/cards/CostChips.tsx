import { RESOURCE_IDS } from '../../constants';
import { t } from '../../messages';
import type { Cost } from '../../types';
import { RESOURCE_ICON } from '../icons';

/** A cost as coloured chips, one per resource, so it reads at a glance. */
export const CostChips = ({ cost }: { readonly cost: Cost }) => {
  const parts = RESOURCE_IDS.flatMap((r) => {
    const n = cost.resources[r];
    return n ? [{ id: r, n }] : [];
  });
  if (parts.length === 0 && cost.credits === 0) return <span className="sm-chip sm-chip-free">{t('free')}</span>;
  return (
    <span className="sm-chips">
      {parts.map(({ id, n }) => <span key={id} className={`sm-chip sm-res-${id}`}><span aria-hidden="true">{RESOURCE_ICON[id]}</span> {n} {t(`resource.${id}`)}</span>)}
      {cost.credits > 0 && <span className="sm-chip sm-chip-cr"><span aria-hidden="true">🪙</span> {t('costCredits', { n: cost.credits })}</span>}
    </span>
  );
};
