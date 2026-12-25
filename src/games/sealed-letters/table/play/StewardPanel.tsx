import { useState } from 'react';
import { Button } from '@/ui';
import type { CardId } from '../../constants';
import { t } from '../../messages';
import type { SealedMoves, SealedView } from '../../types';
import { LetterCard } from '../cards/LetterCard';
import { PlayedPile } from './PlayedPile';

interface StewardPanelProps { readonly G: SealedView; readonly moves: SealedMoves; readonly played: readonly CardId[] }

/** Steward: click the cards to slide under the deck, in order; the one left is kept. */
export const StewardPanel = ({ G, moves, played }: StewardPanelProps) => {
  const [bottom, setBottom] = useState<number[]>([]);

  const hand = G.myHand;
  const need = hand.length - 1;
  const keep = hand.findIndex((_, i) => !bottom.includes(i));
  const toggle = (i: number) => setBottom((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].slice(-need)));

  return (
    <section className="sl-dock sl-dock-on">
      <aside className="sl-dock-side"><PlayedPile cards={played} edition={G.edition} /></aside>
      <div className="sl-steward">
        <h3 className="sl-steward-title">{t('ch.title')}</h3>
        <p className="sl-steward-hint">{t('ch.hint')}</p>
        <div className="sl-cards sl-hero" data-hint="hand">
          {hand.map((c, i) => (
            <LetterCard key={`${c}-${i}`} card={c} edition={G.edition} selected={bottom.includes(i)} badge={bottom.includes(i) ? bottom.indexOf(i) + 1 : undefined}
              onClick={() => toggle(i)} />
          ))}
        </div>
      </div>
      <aside className="sl-dock-side sl-dock-end">
        <Button variant="primary" data-hint="stewardOk" disabled={bottom.length !== need} onClick={() => { moves.chancellor(keep, bottom); setBottom([]); }}>
          {t('ch.confirm')}
        </Button>
      </aside>
    </section>
  );
};
