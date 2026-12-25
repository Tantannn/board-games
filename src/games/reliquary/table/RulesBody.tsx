import { t } from '../messages';

const TYPES = ['open', 'single', 'sealed', 'fixed', 'paired'] as const;

export const RulesBody = () => (
  <>
    <h3>{t('rules.goal.h')}</h3>
    <p>{t('rules.goal')}</p>
    <h3>{t('rules.turn.h')}</h3>
    <p>{t('rules.turn')}</p>
    <h3>{t('rules.types.h')}</h3>
    <ul>
      {TYPES.map((type) => <li key={type}><strong>{t(`auction.${type}`)}</strong>: {t(`help.${type}`)}</li>)}
    </ul>
    <h3>{t('rules.end.h')}</h3>
    <p>{t('rules.end')}</p>
    <p>{t('rules.end.pair')}</p>
    <p>{t('rules.end.next')}</p>
  </>
);
