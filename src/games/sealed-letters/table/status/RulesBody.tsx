import { CARD_IDS } from '../../constants';
import { nameOf, t } from '../../messages';

const SECTIONS = [['rules.goal.h', 'rules.goal'], ['rules.turn.h', 'rules.turn'], ['rules.out.h', 'rules.out'], ['rules.protect.h', 'rules.protect'], ['rules.empty.h', 'rules.empty']] as const;

export const RulesBody = () => (
  <>
    {SECTIONS.map(([h, body]) => (
      <section key={h}><h3>{t(h)}</h3><p>{t(body)}</p></section>
    ))}
    <ul>
      {CARD_IDS.map((id) => <li key={id}><strong>{nameOf('card', id)}</strong>: {nameOf('card', `${id}.rule`)}</li>)}
    </ul>
    <p className="tb-muted">{t('rules.duel')}</p>
    <p className="tb-muted">{t('rules.goals')}</p>
  </>
);
