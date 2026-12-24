import { t } from '../../messages';

const SECTIONS = [
  ['rules.goal.h', 'rules.goal'], ['rules.place.h', 'rules.place'], ['rules.bid.h', 'rules.bid'],
  ['rules.flip.h', 'rules.flip'], ['rules.fail.h', 'rules.fail'], ['rules.next.h', 'rules.next'],
] as const;

export const RulesBody = () => (
  <>
    {SECTIONS.map(([h, body]) => (
      <section key={h}><h3>{t(h)}</h3><p>{t(body)}</p></section>
    ))}
  </>
);
