import { ConfirmDialog } from '@/ui';
import { t } from '../messages';

interface QuitButtonProps {
  readonly onQuit: () => void;
}

export const QuitButton = ({ onQuit }: QuitButtonProps) => (
  <ConfirmDialog triggerLabel={`🚪 ${t('quit')}`} title={t('quitTitle')} message={t('quitMessage')}
    confirmLabel={t('quitConfirm')} cancelLabel={t('quitCancel')} onConfirm={onQuit} />
);
