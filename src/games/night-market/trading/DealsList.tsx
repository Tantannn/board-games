import { t } from '../messages';
import type { GroupDeal } from '../types';
import { dealParticipants, givenBy } from './offers/tradeLogic';
import { describeBundle } from './offers/OffersList';
import { Button } from '@/ui';

interface DealsListProps {
  readonly deals: readonly GroupDeal[];
  readonly me: string;
  /** My own stash: a deal that takes more from me cannot be accepted. */
  readonly myCoins: number;
  readonly names: Readonly<Record<string, string>>;
  readonly onRespond: (id: number, accept: boolean) => void;
  readonly onCancel: (id: number) => void;
}

export const DealsList = ({ deals, me, myCoins, names, onRespond, onCancel }: DealsListProps) => {
  const mine = deals.filter((d) => dealParticipants(d.legs).includes(me));
  if (mine.length === 0) return null;

  return (
    <section className="nm-panel">
      <h3>{t('groupDeals')}</h3>
      {mine.map((d) => (
        <div key={d.id} className="nm-offer">
          <ul className="nm-chains">
            {d.legs.map((l, i) => (
              <li key={i}>{t('legLine', { from: names[l.from] ?? l.from, give: describeBundle(l.give), to: names[l.to] ?? l.to })}</li>
            ))}
          </ul>
          <p className="nm-muted">{t('dealAccepted', { names: d.accepted.map((p) => names[p] ?? p).join(', ') })}</p>
          {d.accepted.includes(me) ? (
            d.proposer === me && <Button size="sm" onClick={() => onCancel(d.id)}>{t('cancel')}</Button>
          ) : (
            <>
              <Button size="sm" data-hint="respond" disabled={givenBy(d.legs, me).coins > myCoins} onClick={() => onRespond(d.id, true)}>{t('accept')}</Button>
              <Button size="sm" data-hint="respond" onClick={() => onRespond(d.id, false)}>{t('decline')}</Button>
            </>
          )}
        </div>
      ))}
    </section>
  );
};
