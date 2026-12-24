import { Collapsible, ZoomImage } from '@/ui';
import { courtArt } from '../../assets';
import { LOYAL, VOX_IDS } from '../../constants';
import { t, nameOf } from '../../messages';
import type { EmbergateView } from '../../types';

interface CourtPanelProps {
  readonly G: EmbergateView;
  readonly names: Readonly<Record<string, string>>;
}

export const cardText = (id: string): string => {
  const base = nameOf('cardText', id);
  const res = LOYAL[id];
  return res ? `${base} ${t('cardText.loyal', { res: nameOf('res', res) })}` : base;
};

const countBy = (list: readonly string[]): [string, number][] => {
  const counts = new Map<string, number>();
  for (const id of list) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts];
};

export const CourtPanel = ({ G, names }: CourtPanelProps) => (
  <Collapsible title={t('court')}>
    <ol className="eg-court" data-tour="court">
      {G.court.row.map((slot, i) => (
        <li key={i} className="eg-court-card">
          {slot ? (
            <>
              <ZoomImage className="eg-court-art" src={courtArt(slot.card)} alt={nameOf('card', slot.card)} labels={{ enlarge: t('enlargeImage'), close: t('close') }}
                caption={cardText(slot.card)} />
              <strong>{i + 1}. {nameOf('card', slot.card)}</strong>
              <em className="tb-muted"> {t(VOX_IDS.includes(slot.card) ? 'cardKind.vox' : 'cardKind.guild')}</em>
              <p>{cardText(slot.card)}</p>
              <p className="eg-agents">
                {slot.agents.length === 0 ? '—' : countBy(slot.agents).map(([id, n]) => (
                  <span key={id} className={`tb-who tb-p${id}`}>{names[id] ?? id} ×{n} </span>
                ))}
              </p>
            </>
          ) : <span className="tb-muted">—</span>}
        </li>
      ))}
    </ol>
    <p className="tb-muted">{t('courtDeck', { n: G.court.deckSize })}</p>
  </Collapsible>
);
