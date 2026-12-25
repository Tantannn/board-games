import { Button, ConfirmBar, useMark } from '@/ui';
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
  const { mark, toggle, clear } = useMark<string>();

  const options = G.discardPile.filter((c) => !hasModule(G, me, cardOf(c).name));
  return (
    <section className="tb-panel tb-active">
      <h3>{t('reviveTitle')}</h3>
      <div className="sm-hand" data-hint="hand">
        {options.map((card) => <CardTile key={card} card={card} selected={mark === card} onSelect={() => toggle(card)} />)}
      </div>
      {mark !== null && (
        <ConfirmBar text={cardOf(mark).name} confirmLabel={t('markConfirm')} cancelLabel={t('markCancel')}
          onConfirm={() => { moves.revive(mark); clear(); }} onCancel={clear} />
      )}
      <Button size="sm" data-hint="none" onClick={() => moves.revive(null)}>{t('reviveNone')}</Button>
    </section>
  );
};
