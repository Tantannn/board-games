import { artifactSprite } from '../../assets';
import { CARDS } from '../../cards';
import { t } from '../../messages';
import { Pressable, ZoomImage } from '@/ui';

interface ArtifactCardProps {
  readonly card: number;
  /** Null shows the card without making it clickable. */
  readonly onPick: (() => void) | null;
}

export const ArtifactCard = ({ card, onPick }: ArtifactCardProps) => {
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

  return onPick
    ? <Pressable className={`${className} rq-pickable`} onClick={onPick}>{body}</Pressable>
    : <span className={className}>{body}</span>;
};
