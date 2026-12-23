import { t } from '../messages';
import type { DealLeg, NightMarketView } from '../types';
import { emptyBundle } from './draftLogic';
import { OfferSide } from './offers/OfferSide';
import { Button, Select } from '@/ui';

interface GroupDealPanelProps {
  readonly G: NightMarketView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly legs: readonly DealLeg[];
  /** Leg whose plots are picked by clicking the map. */
  readonly active: number;
  readonly onChange: (legs: DealLeg[]) => void;
  readonly onActive: (i: number) => void;
  readonly onSend: () => void;
}

// Multi-player deal builder: any number of transfers, all or nothing once everyone accepts.
export const GroupDealPanel = ({ G, me, names, legs, active, onChange, onActive, onSend }: GroupDealPanelProps) => {
  const seats = Object.keys(G.players).filter((id) => !G.left.includes(id));
  const patch = (i: number, leg: Partial<DealLeg>) => onChange(legs.map((l, k) => (k === i ? { ...l, ...leg } : l)));
  const addLeg = () => {
    onChange([...legs, { from: me, to: seats.find((s) => s !== me) ?? me, give: emptyBundle() }]);
    onActive(legs.length);
  };

  return (
    <section className="nm-panel">
      <h3>{t('groupTitle')}</h3>
      <p className="nm-muted">{t('groupText')}</p>
      {legs.map((leg, i) => {
        const giver = G.players[leg.from];
        return (
          <div key={i} className={`nm-offer-side ${i === active ? 'nm-leg-on' : ''}`}>
            <div className="nm-leg-head">
              <strong>{t('legTitle', { n: i + 1 })}</strong>
              <Button size="sm" onClick={() => onChange(legs.filter((_, k) => k !== i))}>{t('legRemove')}</Button>
            </div>
            <div className="nm-leg-parties">
              <label className="nm-leg-party">{t('legFrom')}
                <Select value={leg.from} onChange={(e) => patch(i, { from: e.target.value, give: emptyBundle() })}>
                  {seats.map((id) => <option key={id} value={id}>{names[id] ?? id}</option>)}
                </Select>
              </label>
              <span className="nm-leg-arrow" aria-hidden="true">→</span>
              <label className="nm-leg-party">{t('legTo')}
                <Select value={leg.to} onChange={(e) => patch(i, { to: e.target.value })}>
                  {seats.filter((id) => id !== leg.from).map((id) => <option key={id} value={id}>{names[id] ?? id}</option>)}
                </Select>
              </label>
            </div>
            <Button size="sm" aria-pressed={i === active} onClick={() => onActive(i)}>
              {i === active ? t('legPickOn') : t('legPick')}
            </Button>
            <OfferSide tone="give" title={t('legGives', { name: names[leg.from] ?? leg.from })} bundle={leg.give}
              hand={giver?.vendors ?? []} maxCoins={leg.from === me ? (giver?.coins ?? undefined) : undefined}
              onChange={(give) => patch(i, { give })} />
          </div>
        );
      })}
      <div className="nm-actions">
        <Button onClick={addLeg}>{t('legAdd')}</Button>
        <Button variant="primary" disabled={legs.length < 2} onClick={onSend}>{t('dealSend')}</Button>
      </div>
    </section>
  );
};
