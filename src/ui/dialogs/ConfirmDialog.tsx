import { useRef } from 'react';
import { Button } from '../controls/Button';

export interface ConfirmDialogProps {
  readonly triggerLabel: string;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
}

// Destructive actions confirm first. Native <dialog>: focus trap, Esc cancels, focus returns to the trigger.
export const ConfirmDialog = (props: ConfirmDialogProps) => {
  const { triggerLabel, title, message, confirmLabel, cancelLabel, onConfirm } = props;

  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Button onClick={() => ref.current?.showModal()}>{triggerLabel}</Button>
      <dialog ref={ref} className="ui-dialog" aria-label={title}
        onClose={() => { if (ref.current?.returnValue === 'confirm') onConfirm(); }}>
        <h2>{title}</h2>
        <p>{message}</p>
        <form method="dialog" className="ui-dialog-actions">
          <Button type="submit" value="cancel">{cancelLabel}</Button>
          <Button type="submit" variant="primary" value="confirm">{confirmLabel}</Button>
        </form>
      </dialog>
    </>
  );
};
