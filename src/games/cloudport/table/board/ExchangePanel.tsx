import { cargoSprite } from '../../assets';
import { CARGO_IDS, TRACK } from '../../constants';
import { t } from '../../messages';
import type { CloudportView } from '../../types';
import { CARGO_ICON } from '../icons';
import { Collapsible } from '@/ui';

export const ExchangePanel = ({ G }: { readonly G: CloudportView }) => (
  <Collapsible title={t('exchange')}>
    {CARGO_IDS.map((cargo) => (
      <div key={cargo} className={`cp-exchange cp-${cargo}`}>
        <strong className="cp-cargo">
          <img className="cp-cargo-img" src={cargoSprite(cargo)} alt="" loading="lazy" />
          <span aria-hidden="true">{CARGO_ICON[cargo]}</span>&nbsp;{t(`cargo.${cargo}`)}
        </strong>
        <span className="cp-price">{t('shareWorth', { n: TRACK[G.track[cargo]] ?? 0 })}</span>
        <span className="tb-muted">{t('bankLeft', { n: G.bank[cargo] })}</span>
      </div>
    ))}
  </Collapsible>
);
