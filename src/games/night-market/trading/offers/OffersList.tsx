import { countVendors } from '../../cards/vendorLogic';
import { t } from '../../messages';
import { OfferPreview } from './OfferPreview';
import type { Bundle, Stall, TradeOffer } from '../../types';
import { Button } from '@/ui';

interface OffersListProps {
  readonly offers: readonly TradeOffer[];
  readonly me: string;
  /** My own stash: an offer that asks for more cannot be accepted. */
  readonly myCoins: number;
  readonly stalls: readonly Stall[];
  readonly names: Record<string, string>;
  readonly onRespond: (id: number, accept: boolean) => void;
  readonly onCancel: (id: number) => void;
}

export const describeBundle = (b: Bundle): string => {
  const parts = [
    b.stalls.length ? t('bundleStalls', { list: b.stalls.map((s) => s + 1).join(',') }) : '',
    countVendors(b.vendors).map((g) => `${t(`vendor.${g.vendor}`)} ×${g.count}`).join(', '),
    b.coins ? t('bundleCoins', { n: b.coins }) : '',
  ].filter(Boolean);
  return parts.join(' + ') || t('nothing');
};

export const OffersList = ({ offers, me, myCoins, stalls, names, onRespond, onCancel }: OffersListProps) => {
  const relevant = offers.filter((o) => o.from === me || o.to === me || o.to === null);

  return (
    <section className="nm-panel">
      <h3>{t('offers')}</h3>
      {relevant.length === 0 && <p className="nm-muted">{t('noOffers')}</p>}
      {relevant.map((o) => (
        <div key={o.id} className="nm-offer">
          <p>
            {t('offerLine', { from: names[o.from] ?? o.from, give: describeBundle(o.give), to: o.to === null ? t('everyone') : (names[o.to] ?? o.to), get: describeBundle(o.get) })}
          </p>
          <OfferPreview stalls={stalls} me={me} offer={o} />
          {o.from !== me ? (
            <>
              <Button size="sm" data-hint={o.to === me ? 'respond' : undefined} disabled={o.get.coins > myCoins} onClick={() => onRespond(o.id, true)}>{t('accept')}</Button>
              {o.to !== null && <Button size="sm" data-hint="respond" onClick={() => onRespond(o.id, false)}>{t('decline')}</Button>}
            </>
          ) : (
            <Button size="sm" onClick={() => onCancel(o.id)}>{t('cancel')}</Button>
          )}
        </div>
      ))}
    </section>
  );
};
