import { t } from '../messages';
import type { NightMarketView } from '../types';
import { Button, Pressable } from '@/ui';

interface ClaimPanelProps {
  readonly G: NightMarketView;
  readonly names: Readonly<Record<string, string>>;
  /** Plot numbers (0-based) I have selected so far. */
  readonly picks: readonly number[];
  readonly onToggle: (plot: number) => void;
  readonly onConfirm: () => void;
}

// Phase 1: keep N of the deeds I was dealt. Nobody sees my choice until everyone has chosen.
export const ClaimPanel = ({ G, names, picks, onToggle, onConfirm }: ClaimPanelProps) => {
  const locked = G.myPicks !== null;
  const waiting = Object.keys(G.players).filter((id) => !G.left.includes(id) && !G.claimed.includes(id));

  return (
    <section className={`nm-panel ${locked ? '' : 'nm-waiting'}`}>
      <h3>{t('claimTitle')}</h3>
      {locked ? (
        <p>{t('claimSent')}</p>
      ) : (
        <>
          <p className="nm-muted">{t('claimText', { n: G.keepCount, total: G.myDealt.length })}</p>
          <ul className="nm-tags" data-hint="deed">
            {[...G.myDealt].sort((a, b) => a - b).map((p) => (
              <li key={p}>
                <Pressable className={`nm-tag ${picks.includes(p) ? 'nm-tag-on' : ''}`} aria-pressed={picks.includes(p)}
                  onClick={() => onToggle(p)}>
                  #{p + 1}
                </Pressable>
              </li>
            ))}
          </ul>
          <Button variant="primary" data-hint="keep" disabled={picks.length !== G.keepCount} onClick={onConfirm}>
            {t('claimConfirm')} ({t('claimPicked', { n: picks.length, need: G.keepCount })})
          </Button>
        </>
      )}
      {waiting.length > 0 && <p className="nm-muted">{t('claimWaiting', { names: waiting.map((id) => names[id] ?? id).join(', ') })}</p>}
    </section>
  );
};
