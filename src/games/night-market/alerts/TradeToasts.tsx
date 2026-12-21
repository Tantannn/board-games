import { t } from '../messages';
import type { TradeAlert } from './useTradeAlerts';

interface TradeToastsProps {
  readonly alerts: readonly TradeAlert[];
  readonly names: Readonly<Record<string, string>>;
  readonly onDismiss: (id: string) => void;
}

export const TradeToasts = ({ alerts, names, onDismiss }: TradeToastsProps) => (
  <div className="nm-toasts" role="status" aria-live="polite">
    {alerts.map((a) => (
      <div key={a.id} className={`nm-toast nm-toast-${a.kind}`}>
        <span>{t(`alert.${a.kind}`, { name: names[a.playerId] ?? a.playerId })}</span>
        <button type="button" className="nm-toast-x" aria-label={t('dismiss')} onClick={() => onDismiss(a.id)}>×</button>
      </div>
    ))}
  </div>
);
