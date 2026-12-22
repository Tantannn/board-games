import { TILES, tileKind, type TileId } from '../../constants';
import { tileName } from '../../messages';
import { Pressable } from '@/ui';

interface TileChipProps {
  readonly id: TileId;
  readonly count?: number;
  readonly selected?: boolean;
  readonly onClick?: (() => void) | undefined;
}

export const TileChip = ({ id, count, selected = false, onClick }: TileChipProps) => {
  const body = (
    <>
      <span className="cv-tile-icon" aria-hidden="true">{TILES[id].icon}</span>
      <span className="cv-tile-name">{tileName(id)}</span>
      {count !== undefined && count > 1 && <span className="cv-tile-count">×{count}</span>}
    </>
  );
  const cls = `cv-tile cv-kind-${tileKind(id)} ${selected ? 'cv-tile-on' : ''}`;
  if (!onClick) return <span className={cls}>{body}</span>;
  return <Pressable className={cls} aria-pressed={selected} onClick={onClick}>{body}</Pressable>;
};
