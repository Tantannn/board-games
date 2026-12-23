import { CARGOS, GATE } from '../../constants';
import { t } from '../../messages';
import { openSlot, shipPrice, slotPrice } from '../../rules/placeLogic';
import type { CloudportView, Ship } from '../../types';
import { Pressable } from '@/ui';

const SPACES = Array.from({ length: GATE + 1 }, (_, i) => i);

const position = (ship: Ship): string => {
  if (ship.status === 'sailing') return t('space', { n: ship.space });
  const berth = 'ABC'.charAt(ship.berth ?? 0);
  return t(ship.status === 'dock' ? 'docked' : 'crashed', { berth });
};

interface LaneBoardProps {
  readonly G: CloudportView;
  readonly names: Readonly<Record<string, string>>;
  /** Null when the viewer is not placing an Agent. */
  readonly cash: number | null;
  readonly onPlace: (ship: number) => void;
}

export const LaneBoard = ({ G, names, cash, onPlace }: LaneBoardProps) => (
  <section className="tb-panel">
    <h3>{t('lanes')}</h3>
    {G.ships.length === 0 && <p className="tb-muted">{t('noShips')}</p>}
    {G.ships.map((ship, i) => {
      const price = cash === null ? null : shipPrice(G.ships, i, cash);
      return (
        <div key={ship.cargo} className={`cp-lane cp-${ship.cargo}`}>
          <div className="cp-lane-head">
            <strong className="cp-cargo">{t(`cargo.${ship.cargo}`)}</strong>
            <span className="tb-muted">{t('payout', { n: CARGOS[ship.cargo].payout })}</span>
            <span>{position(ship)}{ship.plundered ? ` · ${t('plundered')}` : ''}</span>
          </div>
          <ol className="cp-track" aria-hidden="true">
            {SPACES.map((n) => (
              <li key={n} className={`${n === GATE ? 'cp-gate' : ''} ${ship.status === 'sailing' && ship.space === n ? 'cp-here' : ''}`}>{n}</li>
            ))}
          </ol>
          <div className="tb-row">
            {ship.crew.map((id, slot) => {
              if (id !== null) return <span key={slot} className={`cp-seat tb-who tb-p${id}`}>{names[id] ?? id}</span>;
              const cost = slotPrice(ship, slot);
              if (price !== null && slot === openSlot(ship)) {
                return (
                  <Pressable key={slot} className="cp-seat cp-open" onClick={() => onPlace(i)}>
                    {t('board', { cargo: t(`cargo.${ship.cargo}`), n: price })}
                  </Pressable>
                );
              }
              return <span key={slot} className="cp-seat tb-muted">{t('emptySlot', { n: cost })}</span>;
            })}
          </div>
        </div>
      );
    })}
  </section>
);
