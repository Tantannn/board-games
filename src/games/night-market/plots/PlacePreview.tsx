import { signed } from '@/lib';
import { bestPlacement } from '../scoring/previewLogic';
import { t } from '../messages';
import type { Stall, VendorType } from '../types';
import { MARKET } from './marketLayout';

interface PlacePreviewProps {
  readonly stalls: readonly Stall[];
  readonly me: string;
  readonly vendor: VendorType;
}

/** Income change from opening the selected tile on my best empty plot (public board only). */
export const PlacePreview = ({ stalls, me, vendor }: PlacePreviewProps) => {
  const best = bestPlacement(stalls, MARKET.neighbours, me, vendor);
  return (
    <p className="nm-preview">
      <span aria-hidden="true">🔮</span>{' '}
      {best ? t('previewPlace', { plot: best.plot + 1, delta: signed(best.delta), joins: best.joins }) : t('previewPlaceNone')}
    </p>
  );
};
