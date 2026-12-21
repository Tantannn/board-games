import { VENDOR_ICON } from '../constants';
import type { Bundle, TradeOffer } from '../types';

interface OffersListProps {
  offers: readonly TradeOffer[];
  me: string;
  names: Record<string, string>;
  onRespond: (id: number, accept: boolean) => void;
  onCancel: (id: number) => void;
}

const describe = (b: Bundle): string => {
  const parts = [
    b.stalls.length ? `stalls ${b.stalls.map((s) => s + 1).join(',')}` : '',
    b.vendors.map((v) => VENDOR_ICON[v]).join(''),
    b.coins ? `${b.coins} coins` : '',
  ].filter(Boolean);
  return parts.join(' + ') || 'nothing';
};

export const OffersList = ({ offers, me, names, onRespond, onCancel }: OffersListProps) => {
  const relevant = offers.filter((o) => o.from === me || o.to === me);

  return (
    <section className="nm-panel">
      <h3>Offers</h3>
      {relevant.length === 0 && <p className="nm-muted">No open offers.</p>}
      {relevant.map((o) => (
        <div key={o.id} className="nm-offer">
          <p>
            <b>{names[o.from]}</b> gives {describe(o.give)} ⇄ <b>{names[o.to]}</b> gives {describe(o.get)}
          </p>
          {o.to === me ? (
            <>
              <button type="button" onClick={() => onRespond(o.id, true)}>Accept</button>
              <button type="button" onClick={() => onRespond(o.id, false)}>Decline</button>
            </>
          ) : (
            <button type="button" onClick={() => onCancel(o.id)}>Cancel</button>
          )}
        </div>
      ))}
    </section>
  );
};
