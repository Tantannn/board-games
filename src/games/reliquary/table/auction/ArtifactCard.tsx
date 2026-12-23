import { CARDS } from '../../cards';
import { t } from '../../messages';
import { Pressable } from '@/ui';

interface ArtifactCardProps {
  readonly card: number;
  /** Null shows the card without making it clickable. */
  readonly onPick: (() => void) | null;
}

export const ArtifactCard = ({ card, onPick }: ArtifactCardProps) => {
  const def = CARDS[card];

  if (!def) return null;

  const body = (
    <>
      <strong>{def.name}</strong>
      <span className="rq-workshop">{t(`workshop.${def.workshop}`)}</span>
      <span className="tb-muted">{t(`auction.${def.auction}`)}</span>
    </>
  );
  const className = `rq-card rq-${def.workshop}`;

  return onPick
    ? <Pressable className={`${className} rq-pickable`} onClick={onPick}>{body}</Pressable>
    : <span className={className}>{body}</span>;
};
