import { nameOf, t } from '../../messages';
import type { LogEvent } from '../../types';

export interface LogLine { readonly who: string | null; readonly text: string }

/** Turns a stored event (ids only) into text; ids are translated here, never stored. */
export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): LogLine => {
  const who = (id: string): string => names[id] ?? id;
  const role = (r: string): string => nameOf('role', r);
  switch (e.kind) {
    case 'turn': return { who: e.player, text: t('log.turn') };
    case 'act': return e.target === null
      ? { who: e.player, text: t('log.act', { action: nameOf('act', e.action) }) }
      : { who: e.player, text: t('log.actTarget', { action: nameOf('act', e.action), target: who(e.target) }) };
    case 'challenge': return { who: e.challenger, text: t('log.challenge', { claimant: who(e.claimant), role: role(e.role) }) };
    case 'proved': return { who: e.player, text: t('log.proved', { role: role(e.role) }) };
    case 'bluff': return { who: e.player, text: t('log.bluff', { role: role(e.role) }) };
    case 'block': return { who: e.player, text: t('log.block', { role: role(e.role) }) };
    case 'blockStands': return { who: null, text: t('log.blockStands', { name: who(e.player) }) };
    case 'lose': return { who: e.player, text: t('log.lose', { role: role(e.role) }) };
    case 'exile': return { who: e.player, text: t('log.exile') };
    case 'gain': return { who: e.player, text: t('log.gain', { n: e.n }) };
    case 'plunder': return { who: e.player, text: t('log.plunder', { n: e.n, target: who(e.target) }) };
    case 'refund': return { who: e.player, text: t('log.refund', { n: e.n }) };
    case 'exchange': return { who: e.player, text: t('log.exchange') };
    case 'fizzle': return { who: null, text: t('log.fizzle', { action: nameOf('act', e.action) }) };
    case 'win': return { who: e.player, text: t('log.win') };
  }
};
