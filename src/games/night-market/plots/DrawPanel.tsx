import { t } from '../messages';
import type { NightMarketView } from '../types';
import { Button } from '@/ui';

interface DrawPanelProps {
  readonly G: NightMarketView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly tiles: number;
  readonly onDraw: () => void;
}

// Phase 2: tiles come out of the bag one player at a time, facedown; all flip after the last draw.
export const DrawPanel = ({ G, me, names, tiles, onDraw }: DrawPanelProps) => {
  const current = G.drawOrder[G.drawing];
  const mine = current === me;

  return (
    <section className={`nm-panel ${mine ? 'nm-waiting' : ''}`}>
      <h3>{t('drawTitle')}</h3>
      <p className="nm-muted">{t('drawText')}</p>
      {mine ? (
        <Button variant="primary" data-hint="draw" className="nm-draw-btn" onClick={onDraw}>{t('drawButton', { n: tiles })}</Button>
      ) : (
        <p>{t('drawWait', { name: names[current ?? ''] ?? '' })}</p>
      )}
    </section>
  );
};
