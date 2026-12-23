import { t } from '../../messages';
import type { ChoicePreview } from '../../rules/previewLogic';

/** What a pending choice does to my "if the Season ended now" score; uses only my own view. */
const deltaClass = (d: number): string => {
  if (d > 0) return 'cv-delta-up';
  return d < 0 ? 'cv-delta-down' : '';
};

export const ChoicePreviewLine = ({ preview }: { readonly preview: ChoicePreview }) => {
  const delta = preview.after - preview.before;
  return (
    <p className="cv-preview" aria-live="polite">
      <span aria-hidden="true">🔮</span> {t('pv.score', { before: preview.before, after: preview.after })}
      <span className={`cv-delta ${deltaClass(delta)}`}>
        {delta > 0 ? `+${delta}` : delta}
      </span>
      {preview.tilesGained > 0 && <span className="cv-part">{t('pv.tiles', { n: preview.tilesGained })}</span>}
      {preview.sealDelta !== 0 && (
        <span className="cv-part">{t('pv.seal', { n: preview.sealDelta > 0 ? `+${preview.sealDelta}` : preview.sealDelta })}</span>
      )}
      {preview.setbackPending && <span className="cv-part">{t('pv.setback')}</span>}
    </p>
  );
};
