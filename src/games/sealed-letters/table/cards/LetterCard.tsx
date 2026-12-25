import { CardZoom, Pressable } from '@/ui';
import { cardArt, cardBack } from '../../assets';
import { CARD_GLYPH, VALUES, type CardId, type Edition } from '../../constants';
import { nameOf, t } from '../../messages';
import { MiniTip } from './MiniTip';

interface LetterCardProps {
  /** Null = a face-down card. */
  readonly card: CardId | null;
  /** Decides the number shown: the classic deck counts its top cards one lower. */
  readonly edition: Edition;
  readonly mini?: boolean;
  readonly selected?: boolean;
  /** 1-based badge, e.g. the order a Steward card goes under the deck. */
  readonly badge?: number | undefined;
  readonly disabled?: boolean;
  readonly onClick?: (() => void) | undefined;
}

const Face = ({ card, edition, mini }: { readonly card: CardId; readonly edition: Edition; readonly mini: boolean }) => {
  const art = cardArt(card);
  return (
    <>
      <span className="sl-value">{VALUES[edition][card]}</span>
      <span className={`sl-emblem ${art ? 'sl-emblem-art' : ''}`}>{art ? <img src={art} alt="" /> : <span aria-hidden="true">{CARD_GLYPH[card]}</span>}</span>
      <strong className="sl-card-name">{nameOf('card', card)}</strong>
      {!mini && <span className="sl-card-rule">{t(`card.${card}.rule`)}</span>}
    </>
  );
};

export const LetterCard = ({ card, edition, mini = false, selected = false, badge, disabled = false, onClick }: LetterCardProps) => {
  const back = cardBack();
  const cls = `sl-card ${mini ? 'sl-card-mini' : ''} ${card === null ? 'sl-card-back' : `sl-c-${card}`}`;
  const backFace = back
    ? <img className="sl-back-art" src={back} alt={t('hidden')} />
    : <span className="sl-back-mark" role="img" aria-label={t('hidden')}>💌</span>;
  const body = card === null ? backFace : <Face card={card} edition={edition} mini={mini} />;
  const tag = badge === undefined ? null : <span className="sl-order">{badge}</span>;
  const art = card === null ? null : cardArt(card);
  const face = onClick
    ? <Pressable className={cls} aria-pressed={selected} disabled={disabled} onClick={onClick}>{body}{tag}</Pressable>
    : <div className={cls}>{body}</div>;
  if (card === null || art === null) return face;
  return (
    <span className={`sl-card-wrap sl-c-${card} ${mini ? 'sl-card-wrap-mini' : ''}`}>
      {face}
      {mini && <MiniTip title={`${VALUES[edition][card]} · ${nameOf('card', card)}`} text={t(`card.${card}.rule`)} />}
      <CardZoom src={art} name={nameOf('card', card)} caption={t(`card.${card}.rule`)} labels={{ enlarge: t('enlargeCard'), close: t('close') }} />
    </span>
  );
};
