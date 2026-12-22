import { assertNever } from '@/lib';
import { t } from '../messages';
import type { GameAlert } from './useGameAlerts';
import { IconButton } from '@/ui';

interface AlertToastsProps {
  readonly alerts: readonly GameAlert[];
  readonly names: Readonly<Record<string, string>>;
  readonly onDismiss: (id: string) => void;
}

const alertText = (a: GameAlert, names: Readonly<Record<string, string>>): string => {
  switch (a.kind) {
    case 'offer':
    case 'deal':
    case 'declined':
    case 'left':
    case 'offline':
    case 'online':
      return t(`alert.${a.kind}`, { name: names[a.playerId] ?? a.playerId });
    case 'place':
      return t('alert.place');
    case 'draw':
      return t('alert.draw');
    case 'night':
      return t('alert.night', { night: a.night });
    default:
      return assertNever(a);
  }
};

export const AlertToasts = ({ alerts, names, onDismiss }: AlertToastsProps) => (
  <div className="nm-toasts" role="status" aria-live="polite">
    {alerts.map((a) => (
      <div key={a.id} className={`nm-toast nm-toast-${a.kind}`}>
        <span>{alertText(a, names)}</span>
        <IconButton tone="plain" label={t('dismiss')} onClick={() => onDismiss(a.id)}>×</IconButton>
      </div>
    ))}
  </div>
);
