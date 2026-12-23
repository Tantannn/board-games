import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '../controls/Button';
import { IconButton } from '../controls/IconButton';

interface BoardFrameProps {
  /** Width / height of the board artwork. */
  readonly ratio: number;
  readonly labels: { readonly enlarge: string; readonly close: string };
  /** The artwork plus anything positioned on it in percent; rendered inline and again in the enlarged view. */
  readonly children: ReactNode;
}

const sized = (ratio: number): CSSProperties & Record<'--ratio', number> => ({ '--ratio': ratio });

export const BoardFrame = ({ ratio, labels, children }: BoardFrameProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  const [open, setOpen] = useState(false);

  const show = () => {
    setOpen(true);
    dialog.current?.showModal();
  };

  return (
    <div className="tb-frame" style={sized(ratio)}>
      <div className="tb-board">{children}</div>
      <IconButton className="tb-board-zoom" label={labels.enlarge} onClick={show}>⤢</IconButton>
      <dialog ref={dialog} className="ui-dialog tb-board-dialog" style={sized(ratio)} onClose={() => setOpen(false)}>
        {open && <div className="tb-board">{children}</div>}
        <form method="dialog" className="ui-dialog-actions">
          <Button type="submit" variant="primary">{labels.close}</Button>
        </form>
      </dialog>
    </div>
  );
};
