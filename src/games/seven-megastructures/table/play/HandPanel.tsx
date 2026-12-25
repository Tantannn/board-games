import { useState } from 'react';
import { Button } from '@/ui';
import { t } from '../../messages';
import { cardOf } from '../../rules/cardLogic';
import type { MegaMoves, MegaView } from '../../types';
import { CardTile } from '../cards/CardTile';
import { CardActions } from './CardActions';

interface HandPanelProps {
  readonly G: MegaView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: MegaMoves;
}

const ACTION_KEY = { build: 'build', stage: 'buildStage', free: 'buildFree', scrap: 'scrap' } as const;

export const HandPanel = ({ G, me, names, moves }: HandPanelProps) => {
  const [selected, setSelected] = useState<string | null>(null);

  const picked = selected !== null && G.myHand.includes(selected) ? selected : null;
  const waiting = G.seats.filter((id) => (G.handSize[id] ?? 0) > 0 && !G.ready[id]);

  if (G.myChoice) {
    return (
      <section className="tb-panel" data-tour="hand">
        <h3>{t('yourHand')}</h3>
        <p role="status">{t('chosen', { action: t(ACTION_KEY[G.myChoice.action]), card: cardOf(G.myChoice.card).name })}</p>
        <p className="tb-muted">{t('waitingFor', { names: waiting.map((id) => names[id] ?? id).join(', ') })}</p>
        <Button size="sm" onClick={() => moves.retract()}>{t('retract')}</Button>
      </section>
    );
  }

  return (
    <section className="tb-panel" data-tour="hand">
      <h3>{t('yourHand')}</h3>
      {G.myHand.length === 0 && <p className="tb-muted">{t('noHand')}</p>}
      <div className="sm-hand" data-hint="hand">
        {G.myHand.map((card) => (
          <CardTile key={card} card={card} selected={card === picked} onSelect={() => setSelected(card === picked ? null : card)} />
        ))}
      </div>
      {picked !== null && <CardActions key={picked} G={G} me={me} card={picked} names={names} moves={moves} />}
    </section>
  );
};
