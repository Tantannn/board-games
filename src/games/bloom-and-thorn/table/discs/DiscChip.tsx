import { Pressable } from '@/ui';
import { discArt } from '../../assets';
import { DISC_GLYPH, type Disc } from '../../constants';
import { t } from '../../messages';

interface DiscChipProps {
  /** Null = a face-down disc of someone else. */
  readonly kind: Disc | null;
  readonly up?: boolean;
  /** Own face-down disc: the owner may peek at it. */
  readonly mine?: boolean;
  readonly label?: string | undefined;
  readonly onClick?: () => void;
  /** Marked, waiting for Confirm. */
  readonly marked?: boolean;
}

export const DiscChip = ({ kind, up = false, mine = false, label, onClick, marked = false }: DiscChipProps) => {
  const faceUp = up && kind !== null;
  const shown = kind !== null && (faceUp || mine) ? kind : null;
  const art = discArt(shown ?? 'back');
  const cls = `bt-disc ${faceUp ? `bt-disc-${kind}` : 'bt-disc-back'} ${art ? 'bt-disc-art' : ''} ${mine && !up ? 'bt-disc-mine' : ''} ${onClick ? 'bt-disc-hit' : ''} ${marked ? 'bt-disc-marked' : ''}`;
  const name = shown === null ? t('disc.hidden') : t(`disc.${shown}`);
  const body = art
    ? <img className="bt-disc-img" src={art} alt="" draggable={false} />
    : <span aria-hidden="true">{shown === null ? '❖' : DISC_GLYPH[shown]}</span>;
  if (!onClick) return <span className={cls} role="img" aria-label={label ?? name}>{body}</span>;
  return <Pressable className={cls} aria-label={label ?? name} aria-pressed={marked} onClick={onClick}>{body}</Pressable>;
};
