import { useRef, type ReactNode } from 'react';
import { Button } from '../controls/Button';
import { IconButton } from '../controls/IconButton';

interface CardZoomProps {
  readonly src: string;
  readonly name: string;
  /** Readable rule text under the large picture. */
  readonly caption?: ReactNode;
  readonly labels: { readonly enlarge: string; readonly close: string };
}

/** Magnify button for a card. Place it beside the card (not inside a button) in a `position: relative` wrapper. */
export const CardZoom = ({ src, name, caption, labels }: CardZoomProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <IconButton className="ui-card-zoom" label={`${labels.enlarge}: ${name}`} onClick={() => dialog.current?.showModal()}>
        <span aria-hidden="true">🔍</span>
      </IconButton>
      <dialog ref={dialog} className="ui-dialog ui-zoomimg-dialog">
        <img src={src} alt={name} />
        <div className="ui-zoomimg-caption"><strong>{name}</strong>{caption && <p>{caption}</p>}</div>
        <form method="dialog" className="ui-dialog-actions">
          <Button type="submit" variant="primary">{labels.close}</Button>
        </form>
      </dialog>
    </>
  );
};
