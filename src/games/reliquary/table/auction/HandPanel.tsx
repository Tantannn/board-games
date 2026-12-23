import { CARDS } from '../../rules/cards';
import { t } from '../../messages';
import type { ReliquaryMoves, ReliquaryView } from '../../types';
import { ArtifactCard } from './ArtifactCard';

interface HandPanelProps {
  readonly G: ReliquaryView;
  readonly me: string;
  readonly moves: ReliquaryMoves;
}

const pickFor = ({ G, me, moves }: HandPanelProps, card: number, index: number): (() => void) | null => {
  const { stage } = G;
  if (stage.kind === 'play') return stage.actor === me ? () => moves.play(index) : null;
  if (stage.kind !== 'pairing' || stage.queue[0] !== me) return null;
  const def = CARDS[card];
  const matches = def?.auction !== 'paired' && def?.workshop === CARDS[stage.card]?.workshop;
  return matches ? () => moves.pair(index) : null;
};

export const HandPanel = (props: HandPanelProps) => {
  // Grouped by Workshop for reading; moves still use the card's index in the real hand.
  const cards = props.G.myHand.map((card, index) => ({ card, index })).sort((a, b) => a.card - b.card);

  return (
    <section className="tb-panel">
      <h3>{t('hand')}</h3>
      {cards.length === 0 && <p className="tb-muted">{t('emptyHand')}</p>}
      <div className="tb-row">
        {cards.map(({ card, index }) => <ArtifactCard key={card} card={card} onPick={pickFor(props, card, index)} />)}
      </div>
    </section>
  );
};
