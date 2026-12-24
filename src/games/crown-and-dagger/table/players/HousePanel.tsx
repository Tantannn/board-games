import type { ReactNode } from 'react';
import { isAlive } from '../../rules/ruleLogic';
import { t } from '../../messages';
import type { CrownView } from '../../types';
import { RoleCard } from '../cards/RoleCard';

interface HousePanelProps {
  readonly G: CrownView;
  readonly me: string;
  readonly name: string;
  readonly active: boolean;
  /** Decree tiles, shown beside the cards while it is the player's turn. */
  readonly children?: ReactNode;
}

export const HousePanel = ({ G, me, name, active, children }: HousePanelProps) => {
  const noble = G.nobles[me];
  if (!noble) return null;
  return (
    <section className={`cd-house ${active ? 'cd-house-on' : ''}`}>
      <header className="cd-house-head">
        <span className="cd-wax" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <div className="cd-house-title">
          <h3>{t('house')}</h3>
          <small>{name}</small>
        </div>
        <span className="cd-gold">🪙 {t('coins', { n: noble.coins })}</span>
      </header>
      <div className="cd-house-body">
        <div className="cd-hand" data-tour="hand">
          {noble.cards.map((c, i) => <RoleCard key={i} role={c.role} revealed={c.revealed} />)}
        </div>
        {children}
      </div>
      {!isAlive(G, me) && <p className="tb-muted">{t('exiled')}</p>}
    </section>
  );
};
