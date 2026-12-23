import { signed } from '@/lib';
import { MARKET } from '../../plots/marketLayout';
import { t } from '../../messages';
import { offerEffect } from '../../scoring/previewLogic';
import type { Stall, TradeOffer } from '../../types';

interface OfferPreviewProps {
  readonly stalls: readonly Stall[];
  readonly me: string;
  readonly offer: TradeOffer;
}

export const OfferPreview = ({ stalls, me, offer }: OfferPreviewProps) => {
  const e = offerEffect(stalls, MARKET.neighbours, me, offer);
  return (
    <p className="nm-preview">
      <span aria-hidden="true">🔮</span>{' '}
      {t('previewOffer', { coins: signed(e.coins), income: signed(e.income), stalls: signed(e.stalls), vendors: signed(e.vendors) })}
    </p>
  );
};
