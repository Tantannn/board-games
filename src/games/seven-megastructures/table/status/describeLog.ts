import { assertNever } from '@/lib';
import { t } from '../../messages';
import { cardOf } from '../../rules/cardLogic';
import type { LogEvent } from '../../types';

export interface LogLine { readonly who: string | null; readonly text: string }

const line = (who: string | null, text: string): LogLine => ({ who, text });

export const describeLog = (e: LogEvent, names: Readonly<Record<string, string>>): LogLine => {
  const name = (id: string): string => names[id] ?? id;
  switch (e.kind) {
    case 'epoch': return line(null, t('log.epoch', { epoch: e.epoch }));
    case 'turn': return line(null, t('log.turn', { turn: e.turn }));
    case 'build': return line(e.player, t(e.free ? 'log.buildFree' : 'log.build', { card: cardOf(e.card).name }));
    case 'stage': return line(e.player, t('log.stage', { stage: e.stage }));
    case 'scrap': return line(e.player, t('log.scrap'));
    case 'trade': return line(e.player, t('log.trade', { amount: e.amount, to: name(e.to) }));
    case 'earn': return line(e.player, t('log.earn', { amount: e.amount }));
    case 'revive': return line(e.player, t('log.revive', { card: cardOf(e.card).name }));
    case 'seventh': return line(e.player, t('log.seventh'));
    case 'conflict': return line(e.player, t(e.result === 'win' ? 'log.win' : 'log.lose', { against: name(e.against), value: e.value }));
    default: return assertNever(e);
  }
};
