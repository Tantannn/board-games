import { ROLE_GLYPH, ROLES, type Role } from '../../constants';
import { t } from '../../messages';

interface DeckPanelProps {
  readonly deck: readonly Role[];
  /** The role whose night step is running. */
  readonly awake: Role | null;
}

/** Every card in play, in wake order. Three of them lie in the tide. */
export const DeckPanel = ({ deck, awake }: DeckPanelProps) => (
  <section className="tb-panel" data-tour="deck">
    <h3>{t('deck')}</h3>
    <ul className="fl-deck">
      {ROLES.filter((role) => deck.includes(role)).map((role) => {
        const copies = deck.filter((r) => r === role).length;
        return (
          <li key={role} className={role === awake ? 'fl-deck-awake' : ''} aria-current={role === awake ? 'step' : undefined}>
            <strong>{ROLE_GLYPH[role]} {t(`role.${role}`)}{copies > 1 ? ` ×${copies}` : ''}</strong>
            <small>{t(`ability.${role}`)}</small>
          </li>
        );
      })}
    </ul>
  </section>
);
