import { cargoSprite } from '../../assets';
import { MORTGAGE_REDEEM } from '../../constants';
import { t } from '../../messages';
import { shareValue } from '../../rules/moneyLogic';
import type { CloudportMoves, CloudportView } from '../../types';
import { Button } from '@/ui';

interface SharesPanelProps {
  readonly G: CloudportView;
  readonly me: string;
  readonly moves: CloudportMoves;
}

export const SharesPanel = ({ G, me, moves }: SharesPanelProps) => {
  const cash = G.cash[me] ?? 0;
  const over = G.stage.kind === 'over';

  return (
    <section className="tb-panel">
      <h3>{t('myShares')}</h3>
      {G.myShares.length === 0 && <p className="tb-muted">{t('noShares')}</p>}
      <ul className="cp-shares">
        {G.myShares.map((share, i) => (
          <li key={i} className={`cp-share cp-${share.cargo}`}>
            <img className="cp-cargo-img" src={cargoSprite(share.cargo)} alt="" loading="lazy" />
            <strong className="cp-cargo">{t(`cargo.${share.cargo}`)}</strong>
            <span>{t('florins', { n: shareValue(G.track, share.cargo) })}</span>
            {share.mortgaged && <span className="tb-muted">{t('isMortgaged')}</span>}
            {!over && (share.mortgaged
              ? <Button size="sm" disabled={cash < MORTGAGE_REDEEM} onClick={() => moves.redeem(i)}>{t('redeem')}</Button>
              : <Button size="sm" onClick={() => moves.mortgage(i)}>{t('mortgage')}</Button>)}
          </li>
        ))}
      </ul>
    </section>
  );
};
