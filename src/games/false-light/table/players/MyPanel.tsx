import type { Role } from '../../constants';
import { t } from '../../messages';
import type { Note } from '../../types';
import { RoleCard } from '../cards/RoleCard';
import { describeNote } from './describeNote';

interface MyPanelProps {
  readonly dealt: Role;
  readonly notes: readonly Note[];
  readonly names: Readonly<Record<string, string>>;
}

/** The card you were dealt (it may have moved since) and what you learned at night. */
export const MyPanel = ({ dealt, notes, names }: MyPanelProps) => (
  <section className="fl-me" data-tour="me">
    <RoleCard role={dealt} />
    <div>
      <h3>{t('myCard', { role: t(`role.${dealt}`) })}</h3>
      <p>{t(`ability.${dealt}`)}</p>
      <h3>{t('myNotes')}</h3>
      {notes.length === 0
        ? <p className="fl-muted">{t('noNotes')}</p>
        : <ul aria-live="polite">{notes.map((n, i) => <li key={i}>{describeNote(n, names)}</li>)}</ul>}
    </div>
  </section>
);
