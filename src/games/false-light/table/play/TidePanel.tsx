import { Pressable } from '@/ui';
import { TIDE_SIZE, type Role } from '../../constants';
import { t } from '../../messages';
import { RoleCard } from '../cards/RoleCard';

interface TidePanelProps {
  /** The three cards once revealed; null while they are secret. */
  readonly tide: readonly Role[] | null;
  readonly marked: readonly number[];
  readonly onPick: ((slot: number) => void) | null;
}

export const TidePanel = ({ tide, marked, onPick }: TidePanelProps) => (
  <section className="fl-tide" data-tour="tide">
    <h3>{t('tide')}</h3>
    <div className="fl-tide-row">
      {Array.from({ length: TIDE_SIZE }, (_, slot) => {
        const card = <RoleCard role={tide?.[slot] ?? null} />;
        const label = t('tideCard', { n: slot + 1 });
        if (onPick === null) return <div key={slot} className="fl-slot">{card}<small>{label}</small></div>;
        return (
          <Pressable key={slot} className="fl-slot fl-hit" data-hint="card" aria-pressed={marked.includes(slot)} aria-label={label} onClick={() => onPick(slot)}>
            {card}<small>{label}</small>
          </Pressable>
        );
      })}
    </div>
  </section>
);
