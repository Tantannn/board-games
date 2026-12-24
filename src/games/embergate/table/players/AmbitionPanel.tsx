import { Collapsible } from '@/ui';
import { AMBS } from '../../constants';
import { t } from '../../messages';
import { standingFor } from '../../rules/scoreLogic';
import type { EmbergateView } from '../../types';

interface AmbitionPanelProps {
  readonly G: EmbergateView;
  readonly names: Readonly<Record<string, string>>;
}

/** Live standings are public: tokens, captives and trophies are all on the table. */
export const AmbitionPanel = ({ G, names }: AmbitionPanelProps) => (
  <Collapsible title={t('ambitions')}>
    {G.markers.length === 0 && <p className="tb-muted">{t('ambNone')}</p>}
    <ul className="eg-amb" data-tour="ambitions">
      {AMBS.map((a) => {
        const marks = G.markers.filter((m) => m.amb === a);
        return (
          <li key={a} className={marks.length > 0 ? 'eg-amb-on' : ''}>
            <strong title={t(`amb.${a}.hint`)}>{t(`amb.${a}`)}</strong>
            {marks.map((m, i) => <span key={i} className="eg-chip">{t('ambMarker', { first: m.value[0], second: m.value[1] })}</span>)}
            <span className="eg-standings">
              {Object.keys(G.p).map((id) => (
                <span key={id} className={`eg-chip tb-who tb-p${id}`}>{names[id] ?? id}: {standingFor(G, id, a)}</span>
              ))}
            </span>
          </li>
        );
      })}
    </ul>
  </Collapsible>
);
