import { VENDOR_ICON } from '../constants';
import { countVendors } from '../cards/vendorLogic';
import { t } from '../messages';
import type { Bundle, TradeOffer } from '../types';

interface OffersListProps {
  readonly offers: readonly TradeOffer[];
  readonly me: string;
  readonly names: Record<string, string>;
  readonly onRespond: (id: number, accept: boolean) => void;
  readonly onCancel: (id: number) => void;
}

const describe = (b: Bundle): string => {
  const parts = [
    b.stalls.length ? t('bundleStalls', { list: b.stalls.map((s) => s + 1).join(',') }) : '',
    countVendors(b.vendors).map((g) => `${VENDOR_ICON[g.vendor]} ${t(`vendor.${g.vendor}`)} ×${g.count}`).join(', '),
    b.coins ? t('bundleCoins', { n: b.coins }) : '',
  ].filter(Boolean);
  return parts.join(' + ') || t('nothing');
};

export const OffersList = ({ offers, me, names, onRespond, onCancel }: OffersListProps) => {
  const relevant = offers.filter((o) => o.from === me || o.to === me);

  return (
    <section className="nm-panel">
      <h3>{t('offers')}</h3>
      {relevant.length === 0 && <p className="nm-muted">{t('noOffers')}</p>}
      {relevant.map((o) => (
        <div key={o.id} className="nm-offer">
          <p>
            {t('offerLine', { from: names[o.from] ?? o.from, give: describe(o.give), to: names[o.to] ?? o.to, get: describe(o.get) })}
          </p>
          {o.to === me ? (
            <>
              <button type="button" className="nm-btn" onClick={() => onRespond(o.id, true)}>{t('accept')}</button>
              <button type="button" className="nm-btn" onClick={() => onRespond(o.id, false)}>{t('decline')}</button>
            </>
          ) : (
            <button type="button" className="nm-btn" onClick={() => onCancel(o.id)}>{t('cancel')}</button>
          )}
        </div>
      ))}
    </section>
  );
};
