import { Button } from '@/ui';
import { t } from '../../messages';
import { cardOf, hasModule } from '../../rules/cardLogic';
import type { MegaMoves, MegaView } from '../../types';
import { CardTile } from '../cards/CardTile';

interface RevivePanelProps {
  readonly G: MegaView;
  readonly me: string;
  readonly moves: MegaMoves;
}

/** Chrono-Vault: pick a discarded module to build free. */
export const RevivePanel = ({ G, me, moves }: RevivePanelProps) => {
  const options = G.discardPile.filter((c) => !hasModule(G, me, cardOf(c).name));
  return (
    <section className="tb-panel tb-active">
      <h3>{t('reviveTitle')}</h3>
      <div className="sm-hand">
        {options.map((card) => <CardTile key={card} card={card} onSelect={() => moves.revive(card)} />)}
      </div>
      <Button size="sm" onClick={() => moves.revive(null)}>{t('reviveNone')}</Button>
    </section>
  );
};
