import { SECTOR_BY_ID, type SectorId } from '../../constants';
import { t } from '../../messages';

/** Rule text of a sector. Basic sectors have no effect of their own: say what their type is worth. */
export const sectorText = (id: SectorId): string => {
  const own = t(`sector.${id}.text`);
  const { type } = SECTOR_BY_ID[id];
  return own !== '' || type === 'experimental' ? own : t(`typeHint.${type}`);
};
