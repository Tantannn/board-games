import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { t } from '../messages';
import { clampZoom, pinchZoom, ZOOM_MIN, ZOOM_STEP } from './zoomLogic';

interface ZoomableBoardProps {
  readonly children: ReactNode;
}

interface Pinch {
  readonly startDistance: number;
  readonly startZoom: number;
}

const zoomVar = (zoom: number): CSSProperties & Record<'--zoom', number> => ({ '--zoom': zoom });

const distance = (pts: ReadonlyMap<number, { x: number; y: number }>): number => {
  const [a, b] = [...pts.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
};

// Zoom with buttons or a two-finger pinch; pan by scrolling when zoomed in.
// During a pinch the CSS variable is written directly (no React state per frame); state commits on release.
export const ZoomableBoard = ({ children }: ZoomableBoardProps) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<Pinch | null>(null);
  const liveZoom = useRef(ZOOM_MIN);

  const [zoom, setZoom] = useState(ZOOM_MIN);

  const applyZoom = (z: number) => {
    liveZoom.current = z;
    wrapRef.current?.style.setProperty('--zoom', String(z));
  };

  const commitZoom = (z: number) => {
    applyZoom(clampZoom(z));
    setZoom(clampZoom(z));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinch.current = { startDistance: distance(pointers.current), startZoom: liveZoom.current };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = pointers.current.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pinch.current) applyZoom(pinchZoom(pinch.current.startZoom, pinch.current.startDistance, distance(pointers.current)));
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (!pinch.current || pointers.current.size >= 2) return;
    pinch.current = null;
    commitZoom(liveZoom.current);
  };

  return (
    <div className="nm-zoom-area">
      <div ref={wrapRef} className={`nm-board-wrap ${zoom > ZOOM_MIN ? 'nm-zoomed' : ''}`}
        style={zoomVar(zoom)}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
        {children}
      </div>
      <div className="nm-zoom-controls">
        <button type="button" className="nm-step" aria-label={t('zoomOut')} disabled={zoom <= ZOOM_MIN}
          onClick={() => commitZoom(zoom - ZOOM_STEP)}>−</button>
        <button type="button" className="nm-btn nm-btn-small" onClick={() => commitZoom(ZOOM_MIN)}>{t('zoomFit')}</button>
        <button type="button" className="nm-step" aria-label={t('zoomIn')} onClick={() => commitZoom(zoom + ZOOM_STEP)}>+</button>
      </div>
    </div>
  );
};
