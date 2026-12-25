import { sealSprite } from '../../assets';
import { t } from '../../messages';
import type { CaravanView, Stage } from '../../types';
import { Pressable } from '@/ui';

interface SealRackProps {
  readonly G: CaravanView;
  readonly me: string;
  readonly selected: number | null;
  /** Null when no bid is being made. */
  readonly onPick: ((seal: number) => void) | null;
}

const highSeal = (stage: Stage): number => (stage.kind === 'auction' ? stage.high?.seal ?? 0 : 0);

export const SealRack = ({ G, me, selected, onPick }: SealRackProps) => (
  <section className="cv-panel" data-tour="seals">
    <h3>{t('mySeals')}</h3>
    <div className="cv-seals">
      {(G.up[me] ?? []).map((n) => (
        <Pressable key={n} className={`cv-seal ${selected === n ? 'cv-seal-on' : ''}`} disabled={onPick === null}
          data-hint={n > highSeal(G.stage) ? 'seal' : undefined}
          aria-label={String(n)} aria-pressed={selected === n} onClick={() => onPick?.(n)}>
          <img src={sealSprite(n)} alt="" />
        </Pressable>
      ))}
    </div>
    {G.myDown.length > 0 && (
      <p className="cv-muted">{t('facedown')}: {G.myDown.join(', ')}</p>
    )}
  </section>
);
