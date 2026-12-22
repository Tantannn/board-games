import { assertNever } from '@/lib';
import { VENDOR_ICON } from '../constants';
import { t } from '../messages';
import type { LogEvent } from '../types';

export type LogTone = 'minor' | 'normal' | 'big';

export interface LogLine {
  /** Seat id of the actor, shown in their colour; null for table-wide events. */
  readonly who: string | null;
  readonly icon: string;
  readonly text: string;
  readonly tone: LogTone;
}

export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): LogLine => {
  const nm = (id: string) => names[id] ?? id;
  switch (e.kind) {
    case 'dealt':
      return { who: e.lead, icon: '🃏', tone: 'normal', text: t('log.dealt', { night: e.night, stalls: e.stalls, vendors: e.vendors }) };
    case 'claimed':
      return { who: null, icon: '🎴', tone: 'normal', text: t('log.claimed') };
    case 'income': {
      const list = Object.entries(e.amounts).map(([id, n]) => `${nm(id)} +${n}`).join(', ');
      return { who: null, icon: '💰', tone: 'big', text: t('log.income', { night: e.night, list }) };
    }
    case 'placed':
      return {
        who: e.player, icon: VENDOR_ICON[e.vendor], tone: 'minor',
        text: t('log.placed', { vendor: t(`vendor.${e.vendor}`), stall: e.stall + 1 }),
      };
    case 'deal':
      return { who: e.a, icon: '🤝', tone: 'big', text: t('log.deal', { a: '', b: nm(e.b) }) };
    case 'groupDeal':
      return { who: null, icon: '🤝', tone: 'big', text: t('log.groupDeal', { names: e.players.map(nm).join(', ') }) };
    case 'declined':
      return { who: e.to, icon: '🚫', tone: 'normal', text: t('log.declined', { to: '', from: nm(e.from) }) };
    case 'left':
      return { who: e.player, icon: '🚪', tone: 'normal', text: t('log.left', { name: '' }) };
    default:
      return assertNever(e);
  }
};
