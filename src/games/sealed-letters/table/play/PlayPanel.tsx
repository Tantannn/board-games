import { t } from '../../messages';
import type { SealedView } from '../../types';
import { LetterCard } from '../cards/LetterCard';
import { Seals } from '../players/OpponentsRow';
import { PlayedPile } from './PlayedPile';
import type { PlayChoice } from './usePlayChoice';

interface PlayPanelProps {
  readonly G: SealedView;
  readonly me: string;
  readonly choice: PlayChoice;
}

/** Bottom dock: what you played, your hand, and your tokens. */
export const PlayPanel = ({ G, me, choice }: PlayPanelProps) => {
  const { mine, forced, index } = choice;
  const tokens = G.tokens[me] ?? 0;

  return (
    <section data-tour="hand" className={`sl-dock ${mine ? 'sl-dock-on' : ''}`}>
      <aside className="sl-dock-side"><PlayedPile cards={G.seats[me]?.discards ?? []} edition={G.edition} /></aside>
      <div className="sl-cards sl-hero" data-hint="hand" aria-label={t('handTitle')}>
        {G.myHand.map((c, i) => (
          <LetterCard key={`${c}-${i}`} card={c} edition={G.edition} selected={index === i} disabled={!mine || (forced && c !== 'countess')}
            onClick={mine ? () => choice.choose(i) : undefined} />
        ))}
      </div>
      <aside className="sl-dock-side sl-dock-end">
        <div className="sl-favor">
          <div className="sl-favor-head"><span className="sl-label">{t('favor')}</span><b>{tokens} / {G.goal}</b></div>
          <Seals n={tokens} goal={G.goal} />
        </div>
      </aside>
    </section>
  );
};
