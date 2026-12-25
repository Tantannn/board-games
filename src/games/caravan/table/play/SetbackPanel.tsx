import { TILES, type TileId } from '../../constants';
import { t, tileName } from '../../messages';
import { previewDiscard } from '../../rules/previewLogic';
import { ChoicePreviewLine } from './ChoicePreviewLine';
import { planSetback } from '../../setbacks/setbackLogic';
import type { CaravanMoves, CaravanView, Stage } from '../../types';
import { TileChip } from '../market/TileChip';
import { Button } from '@/ui';

interface SetbackPanelProps {
  readonly G: CaravanView;
  readonly stage: Extract<Stage, { kind: 'setback' }>;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: CaravanMoves;
  /** Indexes into the option list. */
  readonly picks: readonly number[];
  readonly onToggle: (index: number) => void;
  readonly onSpent: () => void;
}

export const SetbackPanel = ({ G, stage, me, names, moves, picks, onToggle, onSpent }: SetbackPanelProps) => {
  const head = stage.queue[0];
  if (head === undefined) return null;
  const tile = tileName(head);
  if (stage.actor !== me) {
    return <p className="cv-panel">{t('sb.wait', { name: names[stage.actor] ?? stage.actor, tile })}</p>;
  }
  const plan = planSetback(head, G.tableau[me] ?? []);
  if (plan.kind !== 'choose') return null;
  const ready = picks.length === plan.count;
  const chosen = picks.map((i) => plan.options[i]).filter((x): x is TileId => x !== undefined && x in TILES);
  const confirm = () => {
    moves.chooseDiscards(chosen);
    onSpent();
  };

  return (
    <section className="cv-panel cv-active">
      <h3>{t('sb.title', { tile })}</h3>
      <p>{t('sb.text', { n: plan.count })}</p>
      <div className="cv-tiles" data-hint="discard">
        {plan.options.map((id, i) => (
          <TileChip key={`${id}-${i}`} id={id} selected={picks.includes(i)} onClick={() => onToggle(i)} />
        ))}
      </div>
      {picks.length > 0 && <ChoicePreviewLine preview={previewDiscard(G, me, chosen)} />}
      <Button variant="primary" data-hint="discardOk" disabled={!ready} onClick={confirm}>{t('sb.confirm')}</Button>
    </section>
  );
};
