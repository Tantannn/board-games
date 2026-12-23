import { CARGO_IDS, TRACK } from '../../constants';
import { t } from '../../messages';
import type { CloudportView } from '../../types';

export const ExchangePanel = ({ G }: { readonly G: CloudportView }) => (
  <section className="tb-panel">
    <h3>{t('exchange')}</h3>
    {CARGO_IDS.map((cargo) => (
      <div key={cargo} className={`cp-exchange cp-${cargo}`}>
        <strong className="cp-cargo">{t(`cargo.${cargo}`)}</strong>
        <ol className="cp-track">
          {TRACK.map((value, i) => (
            <li key={value} className={G.track[cargo] === i ? 'cp-here' : ''} aria-current={G.track[cargo] === i}>{value}</li>
          ))}
        </ol>
        <span className="tb-muted">{t('bankLeft', { n: G.bank[cargo] })}</span>
      </div>
    ))}
  </section>
);
