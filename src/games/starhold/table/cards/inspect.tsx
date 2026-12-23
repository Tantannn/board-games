import { createContext, useContext, useEffect, useRef } from 'react';
import { roleSprite, sectorSprite } from '../../assets';
import { SECTOR_BY_ID, slotOf, type RoleId, type SectorId } from '../../constants';
import { t } from '../../messages';
import { ROLE_ICON } from './roleIcons';
import { Button } from '@/ui';

export type InspectTarget =
  | { kind: 'sector'; id: SectorId }
  | { kind: 'role'; id: RoleId };

export const InspectContext = createContext<(target: InspectTarget) => void>(() => undefined);
export const useInspect = () => useContext(InspectContext);

interface InspectDialogProps {
  readonly target: InspectTarget | null;
  readonly onClose: () => void;
}

// Big read-only view of one card; native <dialog> gives focus trap and Esc.
export const InspectDialog = ({ target, onClose }: InspectDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (target && !dialog.open) dialog.showModal();
    if (!target && dialog.open) dialog.close();
  }, [target]);

  const sector = target?.kind === 'sector' ? SECTOR_BY_ID[target.id] : null;
  const tone = sector ? `sh-type-${sector.type}` : '';

  return (
    <dialog ref={ref} className={`ui-dialog sh-inspect ${tone}`} aria-label={t('rules')} onClose={onClose}>
      {target?.kind === 'sector' && sector && (
        <>
          <img className="sh-inspect-art" src={sectorSprite(target.id)} alt="" />
          <p className="sh-inspect-type">{t(`type.${sector.type}`)} - {t('cost', { n: sector.cost })}</p>
          <h2>{t(`sector.${target.id}`)}</h2>
          <p className="sh-inspect-text">{t(`sector.${target.id}.text`) || (sector.type === 'experimental' ? t(`type.${sector.type}`) : t(`typeHint.${sector.type}`))}</p>
        </>
      )}
      {target?.kind === 'role' && (
        <>
          {roleSprite(target.id) !== null && <img className="sh-inspect-art" src={roleSprite(target.id) ?? ''} alt="" />}
          <p className="sh-inspect-type">{ROLE_ICON[target.id]} {t('roleBadge', { n: slotOf(target.id) })}</p>
          <h2>{t(`role.${target.id}`)}</h2>
          <p className="sh-inspect-text">{t(`role.${target.id}.text`)}</p>
        </>
      )}
      <form method="dialog" className="ui-dialog-actions">
        <Button type="submit" variant="primary">{t('close')}</Button>
      </form>
    </dialog>
  );
};
