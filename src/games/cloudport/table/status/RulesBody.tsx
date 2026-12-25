import { SPOT_IDS } from '../../constants';
import { t } from '../../messages';

const RUN = ['rules.run.auction', 'rules.run.duties', 'rules.run.place', 'rules.run.gate'] as const;

export const RulesBody = () => (
  <>
    <h3>{t('rules.goal.h')}</h3>
    <p>{t('rules.goal')}</p>
    <h3>{t('rules.run.h')}</h3>
    <ol>{RUN.map((key) => <li key={key}>{t(key)}</li>)}</ol>
    <h3>{t('rules.roles.h')}</h3>
    <ul>
      {SPOT_IDS.map((spot) => <li key={spot}><strong>{t(`spot.${spot}`)}</strong>: {t(`hint.${spot}`)}</li>)}
    </ul>
    <p>{t('rules.plunder')}</p>
    <h3>{t('rules.money.h')}</h3>
    <p>{t('rules.money')}</p>
    <p>{t('rules.stowaway')}</p>
  </>
);
