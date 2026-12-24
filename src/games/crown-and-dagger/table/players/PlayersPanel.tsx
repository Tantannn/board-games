import type { SeatStatus } from '@/lib';
import { AvatarZoom, SeatTag, type AvatarId } from '@/ui';
import { isAlive } from '../../rules/ruleLogic';
import { t } from '../../messages';
import type { CrownView } from '../../types';
import { RoleCard } from '../cards/RoleCard';

interface PlayersPanelProps {
  readonly G: CrownView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
  readonly actor: string | null;
}

export const PlayersPanel = ({ G, me, names, avatars, status, actor }: PlayersPanelProps) => (
  <ul className="cd-opps" data-tour="players" aria-label={t('players')}>
    {G.order.filter((id) => id !== me).map((id) => {
      const noble = G.nobles[id];
      if (!noble) return null;
      const dead = !isAlive(G, id);
      return (
        <li key={id} className={`cd-opp ${actor === id ? 'cd-opp-on' : ''} ${dead ? 'cd-opp-dead' : ''}`}>
          <div className="cd-opp-head">
            <strong className="cd-opp-name">
              <AvatarZoom seat={id} id={avatars[id] ?? 'propeller'} name={names[id] ?? id} labels={{ enlarge: t('enlargePawn'), close: t('close') }} />
              {' '}{names[id] ?? id}
              <SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} />
            </strong>
            <span className="cd-gold">🪙 {noble.coins}</span>
          </div>
          <div className="cd-opp-cards">
            {noble.cards.map((c, i) => <RoleCard key={i} mini role={c.role} revealed={c.revealed} />)}
          </div>
          {dead && <small className="cd-opp-status">{t('exiled')}</small>}
        </li>
      );
    })}
  </ul>
);
