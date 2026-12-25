import { airshipSprite, cargoSprite } from '../../assets';
import { CARGOS } from '../../constants';
import { t } from '../../messages';
import { openSlot, slotPrice } from '../../rules/placeLogic';
import { signed } from '@/lib';
import { previewShip } from '../../rules/previewLogic';
import type { CloudportView, Ship } from '../../types';
import { Avatar, Collapsible, Pressable, ZoomImage, type AvatarId } from '@/ui';

const position = (ship: Ship): string => {
  if (ship.status === 'sailing') return t('space', { n: ship.space });
  const berth = 'ABC'.charAt(ship.berth ?? 0);
  return t(ship.status === 'dock' ? 'docked' : 'crashed', { berth });
};

interface FleetPanelProps {
  readonly G: CloudportView;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  /** Null when the viewer is not placing an Agent. */
  readonly cash: number | null;
  /** No cash and no unmortgaged shares: may board free as a Stowaway. */
  readonly broke: boolean;
  readonly onPlace: (ship: number) => void;
}

export const FleetPanel = ({ G, names, avatars, cash, broke, onPlace }: FleetPanelProps) => (
  <Collapsible title={t('fleet')}>
    {G.ships.length === 0 && <p className="tb-muted" data-tour="fleet">{t('noShips')}</p>}
    <div data-tour={G.ships.length === 0 ? undefined : 'fleet'} className="cp-fleet">
      {G.ships.map((ship, i) => {
        const preview = cash === null ? null : previewShip(G.ships, i, cash, broke);
        const price = preview === null ? null : -preview.cash;
        return (
          <div key={ship.cargo} className={`cp-ship cp-${ship.cargo}`}>
            <ZoomImage className="cp-ship-img" src={airshipSprite(ship.cargo)} alt={t(`cargo.${ship.cargo}`)}
              labels={{ enlarge: t('enlargeImage'), close: t('close') }} />
            <div className="cp-ship-body">
              <div className="cp-lane-head">
                <img className="cp-cargo-img" src={cargoSprite(ship.cargo)} alt="" loading="lazy" />
                <strong className="cp-cargo">{t(`cargo.${ship.cargo}`)}</strong>
                <span className="tb-muted">{t('payout', { n: CARGOS[ship.cargo].payout })}</span>
              </div>
              <span>{position(ship)}{ship.plundered ? ` · ${t('plundered')}` : ''}</span>
              <div className="tb-row">
                {ship.crew.map((id, slot) => {
                  if (id !== null) {
                    return (
                      <span key={slot} className={`cp-seat tb-who tb-p${id}`}>
                        <Avatar id={avatars[id] ?? 'propeller'} /> {names[id] ?? id}
                      </span>
                    );
                  }
                  if (price !== null && slot === openSlot(ship)) {
                    return (
                      <Pressable key={slot} className="cp-seat cp-open" data-hint="spot" onClick={() => onPlace(i)}>
                        {t('board', { cargo: t(`cargo.${ship.cargo}`), n: price })}
                        {preview && cash !== null && <small className="cp-preview"> {t('cashAfter', { n: cash + preview.cash })} ({signed(preview.netWorth)})</small>}
                      </Pressable>
                    );
                  }
                  return <span key={slot} className="cp-seat tb-muted">{t('emptySlot', { n: slotPrice(ship, slot) })}</span>;
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </Collapsible>
);
