import { cargoSprite } from '../../assets';
import { MORTGAGE_REDEEM } from '../../constants';
import { t } from '../../messages';
import { shareValue } from '../../rules/moneyLogic';
import type { CloudportMoves, CloudportView } from '../../types';
import { signed } from '@/lib';
import { previewMortgage, previewRedeem } from '../../rules/previewLogic';
import { Button, Collapsible } from '@/ui';

interface SharesPanelProps {
  readonly G: CloudportView;
  readonly me: string;
  readonly moves: CloudportMoves;
}

export const SharesPanel = ({ G, me, moves }: SharesPanelProps) => {
  const cash = G.cash[me] ?? 0;
  const over = G.stage.kind === 'over';

  return (
    <Collapsible title={t('myShares')}>
      {G.myShares.length === 0 && <p className="tb-muted">{t('noShares')}</p>}
      <ul data-tour="shares" className="cp-shares">
        {G.myShares.map((share, i) => (
          <li key={i} className={`cp-share cp-${share.cargo}`}>
            <img className="cp-cargo-img" src={cargoSprite(share.cargo)} alt="" loading="lazy" />
            <strong className="cp-cargo">{t(`cargo.${share.cargo}`)}</strong>
            <span>{t('florins', { n: shareValue(G.track, share.cargo) })}</span>
            {share.mortgaged && <span className="tb-muted">{t('isMortgaged')}</span>}
            {!over && (share.mortgaged
              ? <Button size="sm" disabled={cash < MORTGAGE_REDEEM} onClick={() => moves.redeem(i)}>{t('redeem')}</Button>
              : <Button size="sm" data-hint="mortgage" onClick={() => moves.mortgage(i)}>{t('mortgage')}</Button>)}
            {!over && <span className="cp-preview">{t('preview.line', share.mortgaged
              ? { cash: signed(previewRedeem().cash), worth: signed(previewRedeem().netWorth) }
              : { cash: signed(previewMortgage().cash), worth: signed(previewMortgage().netWorth) })}</span>}
          </li>
        ))}
      </ul>
    </Collapsible>
  );
};
