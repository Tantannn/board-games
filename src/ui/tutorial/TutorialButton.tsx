import { useContext, useRef, useState } from 'react';
import { Button } from '../controls/Button';
import { IconButton } from '../controls/IconButton';
import { TutorialContext, type TutorialInfo } from './tutorialContext';

const Slides = ({ info, onClose }: { readonly info: TutorialInfo; readonly onClose: () => void }) => {
  const [index, setIndex] = useState(0);

  const { slides, labels } = info;
  const slide = slides[index];
  const last = index === slides.length - 1;
  if (!slide) return null;

  return (
    <>
      <header className="ui-tut-head">
        <h2>{info.title}</h2>
        <IconButton label={labels.close} onClick={onClose}>✕</IconButton>
      </header>
      <p className="ui-tut-step">{labels.step(index + 1, slides.length)}</p>
      {slide.image !== null && <img className="ui-tut-img" src={slide.image} alt="" />}
      <h3 className="ui-tut-title">{slide.title}</h3>
      <p className="ui-tut-body">{slide.body}</p>
      <div className="ui-dialog-actions ui-tut-actions">
        <Button disabled={index === 0} onClick={() => setIndex(index - 1)}>{labels.prev}</Button>
        <Button variant="primary" onClick={() => (last ? onClose() : setIndex(index + 1))}>{last ? labels.done : labels.next}</Button>
      </div>
    </>
  );
};

interface TutorialButtonProps {
  /** Slides to show; defaults to the current room's game. */
  readonly info?: TutorialInfo | null;
  readonly size?: 'sm' | 'md';
}

/** "How to play" button + slide dialog. Renders nothing when there is no tutorial. */
export const TutorialButton = ({ info, size = 'sm' }: TutorialButtonProps) => {
  const fromRoom = useContext(TutorialContext);

  const dialog = useRef<HTMLDialogElement>(null);

  const [open, setOpen] = useState(false);

  const shown = info ?? fromRoom;
  if (!shown || shown.slides.length === 0) return null;

  const show = () => { setOpen(true); dialog.current?.showModal(); };
  const hide = () => { dialog.current?.close(); };

  return (
    <>
      <Button size={size} onClick={show}>{shown.labels.open}</Button>
      <dialog ref={dialog} className="ui-dialog ui-tut" onClose={() => setOpen(false)}>
        {open && <Slides info={shown} onClose={hide} />}
      </dialog>
    </>
  );
};
