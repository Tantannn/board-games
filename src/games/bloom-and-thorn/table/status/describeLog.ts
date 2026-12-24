import { assertNever } from '@/lib';
import { t } from '../../messages';
import type { LogEvent } from '../../types';

export interface LogLine { readonly who: string | null; readonly text: string }

/** Turns a stored event (ids only) into text; ids are translated here, never stored. */
export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): LogLine => {
  const who = (id: string): string => names[id] ?? id;
  switch (e.kind) {
    case 'round': return { who: e.first, text: t('log.round') };
    case 'place': return { who: e.player, text: t('log.place') };
    case 'open': return { who: e.player, text: t('log.open', { n: e.bid }) };
    case 'raise': return { who: e.player, text: t('log.raise', { n: e.bid }) };
    case 'pass': return { who: e.player, text: t('log.pass') };
    case 'challenger': return { who: e.player, text: t('log.challenger', { n: e.bid }) };
    case 'flip': return {
      who: e.player,
      text: t(e.disc === 'thorn' ? 'log.flipThorn' : 'log.flipBloom', { owner: who(e.owner) }),
    };
    case 'success': return { who: e.player, text: t('log.success') };
    case 'fail': return { who: e.player, text: t('log.fail') };
    case 'lose': return { who: e.player, text: t('log.lose') };
    case 'out': return { who: e.player, text: t('log.out') };
    case 'win': return { who: e.player, text: t('log.win') };
    default: return assertNever(e);
  }
};
