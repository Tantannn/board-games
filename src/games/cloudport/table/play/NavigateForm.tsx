import { useState } from 'react';
import { t } from '../../messages';
import { isLegalShift, navRange } from '../../rules/navigateLogic';
import type { CloudportMoves, CloudportView, Stage } from '../../types';
import { Button, Select } from '@/ui';

interface NavigateFormProps {
  readonly G: CloudportView;
  readonly stage: Extract<Stage, { kind: 'navigate' }>;
  readonly moves: CloudportMoves;
}

export const NavigateForm = ({ G, stage, moves }: NavigateFormProps) => {
  const [deltas, setDeltas] = useState<Record<number, number>>({});

  const role = stage.queue[0] ?? 'navJunior';
  const range = navRange(role);
  const options = Array.from({ length: range * 2 + 1 }, (_, i) => i - range);
  const shifts = G.ships.map((_, ship) => ({ ship, delta: deltas[ship] ?? 0 })).filter((s) => s.delta !== 0);
  const send = (next: typeof shifts) => {
    setDeltas({});
    moves.navigate(next);
  };

  return (
    <>
      <h3>{t('navTitle')}</h3>
      <p className="tb-muted">{t(`hint.${role}`)}</p>
      <div className="tb-row">
        {G.ships.map((ship, i) => ship.status === 'sailing' && (
          <label key={ship.cargo}>{t(`cargo.${ship.cargo}`)}{' '}
            <Select data-hint="shift" value={deltas[i] ?? 0} onChange={(e) => setDeltas((cur) => ({ ...cur, [i]: Number(e.target.value) }))}>
              {options.map((n) => <option key={n} value={n}>{n > 0 ? `+${n}` : n}</option>)}
            </Select>
          </label>
        ))}
      </div>
      <div className="tb-row">
        <Button variant="primary" data-hint="move" disabled={shifts.length === 0 || !isLegalShift(role, G.ships, shifts)}
          onClick={() => send(shifts)}>
          {t('move')}
        </Button>
        <Button data-hint="stay" onClick={() => send([])}>{t('noMove')}</Button>
      </div>
    </>
  );
};
