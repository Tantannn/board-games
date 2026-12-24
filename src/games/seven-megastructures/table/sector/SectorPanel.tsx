import { Collapsible } from '@/ui';
import { COLORS } from '../../constants';
import { megaSprite } from '../../assets/art';
import { t, type MessageKey } from '../../messages';
import { cardOf, megastructureOf, stageDefs } from '../../rules/cardLogic';
import type { MegaView } from '../../types';
import { RESOURCE_ICON } from '../icons';
import { CardTile } from '../cards/CardTile';
import { CostChips } from '../cards/CostChips';
import { stageEffectText } from '../cards/cardText';

interface SectorPanelProps {
  readonly G: MegaView;
  readonly owner: string;
  readonly name: string;
  readonly tag?: string;
  readonly defaultOpen?: boolean;
}

const stageClass = (index: number, built: number): string => {
  if (index < built) return 'sm-stage sm-stage-done';
  return index === built ? 'sm-stage sm-stage-next' : 'sm-stage';
};

/** A player's Megastructure (stages) and the modules in their sector, grouped by colour. */
export const SectorPanel = ({ G, owner, name, tag, defaultOpen = true }: SectorPanelProps) => {
  const mega = megastructureOf(G, owner);
  const built = G.stages[owner] ?? 0;
  const banner = megaSprite(mega.number);
  const cards = (G.city[owner] ?? []).map((id) => ({ id, def: cardOf(id) }));

  return (
    <Collapsible className={`tb-p${owner}`} defaultOpen={defaultOpen}
      title={<><span className="tb-who">{t('sector', { name })}</span> {tag && <span className="tb-muted">{tag}</span>}</>}>
      <div className="sm-mega-row" data-tour="sector">
        {banner !== null && <img className="sm-mega-art" src={banner} alt="" loading="lazy" draggable={false} />}
        <div className="sm-mega-info">
          <p className="sm-mega">
            <strong>{t(`mega.${mega.number}` as MessageKey)}</strong>
            <span className="sm-chip sm-side">{t('megaSide', { side: G.side })}</span>
            <span className={`sm-chip sm-res-${mega.start}`}><span aria-hidden="true">{RESOURCE_ICON[mega.start]}</span> {t(`resource.${mega.start}`)}</span>
          </p>
          <ol className="sm-stages">
            {stageDefs(G, owner).map((stage, i) => (
              <li key={i} className={stageClass(i, built)}>
                <span className="sm-stage-no" aria-hidden="true">{i < built ? '✓' : i + 1}</span>
                <span className="sm-stage-body">
                  <strong>{t('stageNo', { n: i + 1 })}</strong>{i < built && <span className="tb-muted"> {t('stageBuilt')}</span>}
                  <CostChips cost={stage.cost} />
                  <span className="sm-stage-effect">{stageEffectText(stage.effect)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {cards.length === 0 && <p className="tb-muted">{t('noModules')}</p>}
      {COLORS.map((color) => {
        const group = cards.filter((c) => c.def.color === color);
        return group.length === 0 ? null : (
          <div key={color} className="sm-group">
            {group.map(({ id }) => <CardTile key={id} card={id} />)}
          </div>
        );
      })}
    </Collapsible>
  );
};
