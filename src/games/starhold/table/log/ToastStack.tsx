import { useEffect } from 'react';
import { slotOf } from '../../constants';
import { t } from '../../messages';
import { Pressable } from '@/ui';
import { describeLog } from './describeLog';
import type { Toast } from './useToasts';

interface ToastStackProps {
  readonly toast: Toast | null;
  readonly waiting: number;
  readonly names: Readonly<Record<string, string>>;
  readonly onDismiss: (id: number) => void;
}

// One pop-up at a time; the next one appears when this one expires or is clicked away.
export const ToastStack = ({ toast, waiting, names, onDismiss }: ToastStackProps) => {
  const id = toast?.id;
  const ms = toast?.ms ?? 0;

  useEffect(() => {
    if (id === undefined) return undefined;
    const timer = setTimeout(() => onDismiss(id), ms);
    return () => clearTimeout(timer);
  }, [id, ms, onDismiss]);

  return (
    <div className="sh-toasts" role="status" aria-live="polite">
      {toast && (
        <Pressable key={toast.id} className={`sh-toast sh-toast-${toast.event.kind} ${toast.big ? 'sh-toast-big' : ''}`}
          onClick={() => onDismiss(toast.id)}>
          <span className="sh-toast-icon" aria-hidden="true">{toast.icon}</span>
          <span>
            {toast.role !== null && <strong className="sh-toast-role">{t('roleBadge', { n: slotOf(toast.role) })}</strong>}
            {describeLog(toast.event, (pid) => names[pid] ?? pid)}
            {waiting > 0 && <span className="sh-toast-more">{t('toastMore', { n: waiting })}</span>}
          </span>
        </Pressable>
      )}
    </div>
  );
};
