import type { SeatStatus } from '@/lib';
import { AvatarZoom, Pressable, SeatTag, type AvatarId } from '@/ui';
import { t } from '../../messages';
import type { SealedView } from '../../types';
import { LetterCard } from '../cards/LetterCard';

interface OpponentsRowProps {
  readonly G: SealedView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
  readonly actor: string | null;
  /** While a card needs a target: who can be picked, who is, and how. */
  readonly pick?: { readonly ids: readonly string[]; readonly chosen: string | null; readonly onPick: (id: string) => void } | undefined;
}

export const Seals = ({ n, goal }: { readonly n: number; readonly goal: number }) => (
  <span className="sl-seals" role="img" aria-label={t('tokens', { n })}>
    {Array.from({ length: goal }, (_, i) => <span key={i} className={`sl-seal ${i < n ? 'sl-seal-on' : ''}`} />)}
  </span>
);

export const OpponentsRow = ({ G, me, names, avatars, status, actor, pick }: OpponentsRowProps) => (
  <ul data-tour="players" className="sl-opps" aria-label={t('players')}>
    {G.order.filter((id) => id !== me).map((id) => {
      const seat = G.seats[id];
      if (!seat) return null;
      const pickable = pick !== undefined && pick.ids.includes(id);
      const chosen = pick !== undefined && pick.chosen === id;
      return (
        <li key={id} className={`sl-opp ${actor === id ? 'sl-opp-on' : ''} ${seat.out ? 'sl-opp-out' : ''} ${pickable ? 'sl-opp-pick' : ''} ${chosen ? 'sl-opp-chosen' : ''}`}>
          {pickable && <Pressable className="sl-opp-hit" data-hint="target" aria-pressed={chosen} aria-label={t('pickThem', { name: names[id] ?? id })} onClick={() => pick.onPick(id)} />}
          {chosen && <span className="sl-target-tag">{t('targeted')}</span>}
          <div className="sl-opp-id">
            <AvatarZoom seat={id} id={avatars[id] ?? 'propeller'} name={names[id] ?? id} labels={{ enlarge: t('enlargePawn'), close: t('close') }} />
            <div className="sl-opp-meta">
              <strong className="sl-opp-name">
                {names[id] ?? id}
                <SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} />
                {seat.out && <span className="sl-flag sl-flag-out">{t('statusOut')}</span>}
                {seat.protectedUntilTurn && !seat.out && <span className="sl-flag">🛡 {t('statusProtected')}</span>}
              </strong>
              <Seals n={G.tokens[id] ?? 0} goal={G.goal} />
            </div>
          </div>
          <span className="sl-divider" aria-hidden="true" />
          <div className="sl-opp-cards">
            {!seat.out && <LetterCard mini card={null} edition={G.edition} />}
            <div className="sl-pile">{seat.discards.map((c, i) => <LetterCard key={i} mini card={c} edition={G.edition} />)}</div>
          </div>
        </li>
      );
    })}
  </ul>
);
