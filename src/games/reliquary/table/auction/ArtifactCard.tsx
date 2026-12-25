import { artifactSprite } from '../../assets';
import { CARDS } from '../../rules/cards';
import { t } from '../../messages';
import { CardZoom, Pressable, ZoomImage } from '@/ui';

interface ArtifactCardProps {
  readonly card: number;
  /** Null shows the card without making it clickable. */
  readonly onPick: (() => void) | null;
  /** Marked, waiting for Confirm. */
  readonly marked?: boolean;
}

export const ArtifactCard = ({ card, onPick, marked = false }: ArtifactCardProps) => {
  const def = CARDS[card];

  if (!def) return null;

  const alt = `${def.name}, ${t(`workshop.${def.workshop}`)}`;
  const body = (
    <>
      {onPick
        ? <img className="rq-art" src={artifactSprite(card)} alt={alt} loading="lazy" />
        : <ZoomImage className="rq-art" src={artifactSprite(card)} alt={alt} labels={{ enlarge: t('enlargeImage'), close: t('close') }} />}
      <span className="rq-auction">{t(`auction.${def.auction}`)}</span>
    </>
  );
  const className = `rq-card rq-${def.workshop}`;

  if (!onPick) return <span className={className}>{body}</span>;

  return (
    <span className="rq-card-wrap">
      <Pressable className={`${className} rq-pickable ${marked ? 'rq-marked' : ''}`} data-hint="card" aria-pressed={marked} onClick={onPick}>{body}</Pressable>
      <CardZoom src={artifactSprite(card)} name={def.name} caption={t(`auction.${def.auction}`)} labels={{ enlarge: t('enlargeImage'), close: t('close') }} />
    </span>
  );
};
