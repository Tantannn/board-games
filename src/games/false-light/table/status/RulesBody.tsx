import { t } from '../../messages';

const SECTIONS = ['goal', 'setup', 'night', 'day', 'vote', 'win', 'edge'] as const;

export const RulesBody = () => (
  <>
    {SECTIONS.map((s) => <section key={s}><h3>{t(`rules.${s}.h`)}</h3><p className="fl-rules-text">{t(`rules.${s}`)}</p></section>)}
  </>
);
