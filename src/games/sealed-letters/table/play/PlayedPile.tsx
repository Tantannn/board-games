import { t } from '../../messages';
import type { CardId, Edition } from '../../constants';
import { LetterCard } from '../cards/LetterCard';

/** Cards this player has played or discarded this round, oldest first. */
export const PlayedPile = ({ cards, edition }: { readonly cards: readonly CardId[]; readonly edition: Edition }) => (
  <div className="sl-mine-played">
    <small>{t('played')}</small>
    <div className="sl-pile">
      {cards.length === 0 ? <span className="sl-empty">{t('playedNone')}</span> : cards.map((c, i) => <LetterCard key={i} mini card={c} edition={edition} />)}
    </div>
  </div>
);
