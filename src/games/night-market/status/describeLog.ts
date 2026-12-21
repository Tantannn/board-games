import { assertNever } from '@/lib';
import { t } from '../messages';
import type { LogEvent } from '../types';

export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): string => {
  switch (e.kind) {
    case 'dealt':
      return t('log.dealt', { night: e.night, stalls: e.stalls, vendors: e.vendors });
    case 'income': {
      const list = Object.entries(e.amounts).map(([id, n]) => `${names[id] ?? id} +${n}`).join(', ');
      return t('log.income', { night: e.night, list });
    }
    case 'deal':
      return t('log.deal', { a: names[e.a] ?? e.a, b: names[e.b] ?? e.b });
    case 'declined':
      return t('log.declined', { to: names[e.to] ?? e.to, from: names[e.from] ?? e.from });
    case 'left':
      return t('log.left', { name: names[e.player] ?? e.player });
    default:
      return assertNever(e);
  }
};
