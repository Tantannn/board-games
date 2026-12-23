import { CardZoom, Pressable } from '@/ui';
import { t } from '../../messages';
import { cardOf } from '../../rules/cardLogic';
import { cardSprite } from '../../assets/art';
import { effectText } from './cardText';
import { CostChips } from './CostChips';

interface CardTileProps {
  readonly card: string;
  readonly selected?: boolean;
  readonly onSelect?: () => void;
}

/** One module card: art on top, then name, cost and effect. */
export const CardTile = ({ card, selected = false, onSelect }: CardTileProps) => {
  const def = cardOf(card);
  const art = cardSprite(def.id);
  const body = (
    <>
      {art !== null && <img className="sm-card-art" src={art} alt="" loading="lazy" draggable={false} />}
      <strong className="sm-card-name">{def.name}</strong>
      <span className="sm-card-kind">{t(`color.${def.color}`)} <CostChips cost={def.cost} /></span>
      <span className="sm-card-effect">{effectText(def.effect)}</span>
      {def.chainFrom.length > 0 && <span className="tb-muted">{t('chainFrom', { name: def.chainFrom.join(' / ') })}</span>}
    </>
  );
  return (
    <div className="sm-card-wrap">
      {onSelect
        ? <Pressable className={`sm-card sm-pick sm-${def.color}`} aria-pressed={selected} onClick={onSelect}>{body}</Pressable>
        : <div className={`sm-card sm-${def.color}`}>{body}</div>}
      {art !== null && <CardZoom src={art} name={def.name} caption={effectText(def.effect)} labels={{ enlarge: t('enlargeCard'), close: t('close') }} />}
    </div>
  );
};
