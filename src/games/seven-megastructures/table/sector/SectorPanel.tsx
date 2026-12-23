import { COLORS } from '../../constants';
import { t, type MessageKey } from '../../messages';
import { cardOf, megastructureOf, stageDefs } from '../../rules/cardLogic';
import type { MegaView } from '../../types';
import { CardTile } from '../cards/CardTile';
import { costText, stageEffectText } from '../cards/cardText';

interface SectorPanelProps {
  readonly G: MegaView;
  readonly owner: string;
  readonly name: string;
  readonly tag?: string;
}

/** A player's Megastructure (stages) and the modules in their sector, grouped by colour. */
export const SectorPanel = ({ G, owner, name, tag }: SectorPanelProps) => {
  const mega = megastructureOf(G, owner);
  const built = G.stages[owner] ?? 0;
  const cards = (G.city[owner] ?? []).map((id) => ({ id, def: cardOf(id) }));

  return (
    <section className={`tb-panel tb-p${owner}`}>
      <h3><span className="tb-who">{t('sector', { name })}</span> {tag && <span className="tb-muted">{tag}</span>}</h3>
      <p className="sm-mega">
        <strong>{t(`mega.${mega.number}` as MessageKey)}</strong> <span className="tb-muted">{t('megaSide', { side: G.side })} · {t(`resource.${mega.start}`)}</span>
      </p>
      <ol className="sm-stages">
        {stageDefs(G, owner).map((stage, i) => (
          <li key={i} className={i < built ? 'sm-stage sm-stage-done' : 'sm-stage'}>
            <strong>{t('stageNo', { n: i + 1 })}</strong> {i < built && <span>✓ {t('stageBuilt')}</span>}
            <span className="tb-muted"> {costText(stage.cost)}</span>
            <span> {stageEffectText(stage.effect)}</span>
          </li>
        ))}
      </ol>
      {cards.length === 0 && <p className="tb-muted">{t('noModules')}</p>}
      {COLORS.map((color) => {
        const group = cards.filter((c) => c.def.color === color);
        return group.length === 0 ? null : (
          <div key={color} className="sm-group">
            {group.map(({ id }) => <CardTile key={id} card={id} />)}
          </div>
        );
      })}
    </section>
  );
};
