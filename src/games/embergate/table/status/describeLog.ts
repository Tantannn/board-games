import { t, nameOf } from '../../messages';
import type { LogEvent } from '../../types';

export interface LogLine { readonly who: string | null; readonly text: string }

const s = (v: string | number | undefined): string => String(v ?? '');
const cardLabel = (suit: string, rank: string | number | undefined): string =>
  t('card', { suit: nameOf('suit', suit), rank: s(rank) });

/** Turns a stored event (key + ids) into text; ids are translated here, never stored. */
export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): LogLine => {
  const v = e.vars;
  const who = (id: string | number | undefined): string => names[s(id)] ?? s(id);
  const line = (text: string): LogLine => ({ who: e.player, text });
  switch (e.key) {
    case 'chapter': return { who: null, text: t('log.chapter', { n: s(v.n) }) };
    case 'play': {
      const text = t(`log.play.${s(v.mode)}` as 'log.play.lead', { card: cardLabel(s(v.suit), v.rank) });
      return line(v.seize ? `${text} ${t('log.seize')}` : text);
    }
    case 'declare': return line(t('log.declare', { amb: nameOf('amb', s(v.amb)), first: s(v.first), second: s(v.second) }));
    case 'tax': return line(t(v.rival ? 'log.taxRival' : 'log.tax', { res: nameOf('res', s(v.res)), sys: nameOf('sys', s(v.sys)), n: s(v.n) }));
    case 'build': return line(t(`log.build.${s(v.what)}` as 'log.build.city', { sys: v.sys === 'all' ? '' : nameOf('sys', s(v.sys)), n: s(v.n) }));
    case 'repair': return line(t('log.repair', { n: s(v.n) }));
    case 'move': return line(t('log.move', { n: s(v.n), from: nameOf('sys', s(v.from)), to: nameOf('sys', s(v.to)) }));
    case 'battle': return line(t('log.battle', {
      defender: who(v.defender), sys: nameOf('sys', s(v.sys)), dice: s(v.dice), ship: s(v.ship), bld: s(v.bld), self: s(v.self), stolen: s(v.stolen),
    }));
    case 'influence': return line(t('log.influence', { card: nameOf('card', s(v.card)), n: s(v.n) }));
    case 'secure': return line(t('log.secure', { card: nameOf('card', s(v.card)) }));
    case 'ability': {
      const id = s(v.id);
      return line(t('log.ability', { id: nameOf('ability', id) }));
    }
    case 'arm': return line(t('log.arm', { res: nameOf('res', s(v.res)) }));
    case 'pass': return line(t('log.pass'));
    case 'mulligan': return line(t('log.mulligan'));
    case 'unrest': return line(t('log.unrest', { res: nameOf('res', s(v.res)) }));
    case 'ransack': return line(t('log.ransack', { card: nameOf('card', s(v.card)), victim: who(v.victim) }));
    case 'score': return line(t('log.score', { n: s(v.n), amb: nameOf('amb', s(v.amb)) }));
    default: return line(e.key);
  }
};
