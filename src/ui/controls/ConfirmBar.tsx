import { Button } from './Button';

interface ConfirmBarProps {
  /** What is marked, e.g. a disc or player name; the bar is hidden by the caller when nothing is marked. */
  readonly text: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** Second step of a two-step pick: the click only marks, this bar makes it happen. */
export const ConfirmBar = ({ text, confirmLabel, cancelLabel, onConfirm, onCancel }: ConfirmBarProps) => (
  <div className="ui-confirm-bar" role="group" aria-live="polite">
    <span className="ui-confirm-text">{text}</span>
    <Button variant="primary" data-hint="confirm" onClick={onConfirm}>{confirmLabel}</Button>
    <Button onClick={onCancel}>{cancelLabel}</Button>
  </div>
);
