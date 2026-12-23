import { Pressable } from '@/ui';
import { t } from '../../messages';
import { cardOf } from '../../rules/cardLogic';
import { cardSprite } from '../../assets/cardArt';
import { costText, effectText } from './cardText';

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
      <span className="sm-card-kind">{t(`color.${def.color}`)} · {costText(def.cost)}</span>
      <span className="sm-card-effect">{effectText(def.effect)}</span>
      {def.chainFrom.length > 0 && <span className="tb-muted">{t('chainFrom', { name: def.chainFrom.join(' / ') })}</span>}
    </>
  );
  if (!onSelect) return <div className={`sm-card sm-${def.color}`}>{body}</div>;
  return <Pressable className={`sm-card sm-pick sm-${def.color}`} aria-pressed={selected} onClick={onSelect}>{body}</Pressable>;
};
