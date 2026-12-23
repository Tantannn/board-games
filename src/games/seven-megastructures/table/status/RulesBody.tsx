import { t } from '../../messages';

const SECTIONS = ['goal', 'turn', 'actions', 'trade', 'conflict', 'score'] as const;

export const RulesBody = () => (
  <>
    {SECTIONS.map((s) => (
      <section key={s}>
        <h3>{t(`rules.${s}.h`)}</h3>
        <p>{t(`rules.${s}`)}</p>
      </section>
    ))}
  </>
);
