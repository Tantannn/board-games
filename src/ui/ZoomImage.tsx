import { useRef, type ReactNode } from 'react';
import { Button } from './controls/Button';
import { Pressable } from './controls/Pressable';

interface ZoomImageProps {
  readonly src: string;
  readonly alt: string;
  readonly labels: { readonly enlarge: string; readonly close: string };
  /** Class for the small inline picture. */
  readonly className?: string;
  /** Text shown under the large picture. */
  readonly caption?: ReactNode;
}

/** A picture you can click to see large in a dialog. */
export const ZoomImage = ({ src, alt, labels, className, caption }: ZoomImageProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <span className="ui-zoomimg">
      <Pressable className="ui-zoomimg-btn" aria-label={`${labels.enlarge}: ${alt}`} onClick={() => dialog.current?.showModal()}>
        <img className={className} src={src} alt="" loading="lazy" />
      </Pressable>
      <dialog ref={dialog} className="ui-dialog ui-zoomimg-dialog">
        <img src={src} alt={alt} />
        {caption && <div className="ui-zoomimg-caption">{caption}</div>}
        <form method="dialog" className="ui-dialog-actions">
          <Button type="submit" variant="primary">{labels.close}</Button>
        </form>
      </dialog>
    </span>
  );
};
