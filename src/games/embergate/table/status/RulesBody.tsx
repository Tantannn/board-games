import { AMBS, BOARD_SLOTS, DIE_KINDS, RES, SLOT_KEYS } from '../../constants';
import { t } from '../../messages';
import { DICE_LABEL, facesText } from './describeDice';

const ROUND = ['rules.round.1', 'rules.round.2', 'rules.round.3'] as const;
const SECTIONS = [['rules.act.h', 'rules.act'], ['rules.control.h', 'rules.control'], ['rules.amb.h', 'rules.amb'], ['rules.court.h', 'rules.court']] as const;

export const RulesBody = () => (
  <>
    <h3>{t('rules.goal.h')}</h3>
    <p>{t('rules.goal')}</p>
    <h3>{t('rules.round.h')}</h3>
    <ol>{ROUND.map((key) => <li key={key}>{t(key)}</li>)}</ol>
    {SECTIONS.map(([h, body]) => (
      <section key={h}><h3>{t(h)}</h3><p>{t(body)}</p></section>
    ))}
    <h3>{t('rules.battle.h')}</h3>
    <p>{t('rules.battle', { slots: SLOT_KEYS.slice(0, BOARD_SLOTS).join(', ') })}</p>
    <ul>
      {DIE_KINDS.map((k) => <li key={k}><strong>{t(DICE_LABEL[k])}</strong>: {facesText(k)}</li>)}
    </ul>
    <ul>
      {AMBS.map((a) => <li key={a}><strong>{t(`amb.${a}`)}</strong>: {t(`amb.${a}.hint`)}</li>)}
      {RES.map((r) => <li key={r}><strong>{t(`res.${r}`)}</strong>: {t(`res.${r}.hint`)}</li>)}
    </ul>
  </>
);
