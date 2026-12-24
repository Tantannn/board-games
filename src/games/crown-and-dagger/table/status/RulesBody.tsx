import { t } from '../../messages';

const SECTIONS = [['rules.goal.h', 'rules.goal'], ['rules.turn.h', 'rules.turn'], ['rules.challenge.h', 'rules.challenge'], ['rules.block.h', 'rules.block']] as const;

export const RulesBody = () => (
  <>
    {SECTIONS.map(([h, body]) => (
      <section key={h}><h3>{t(h)}</h3><p>{t(body)}</p></section>
    ))}
    <p className="tb-muted">{t('rules.duel')}</p>
  </>
);
