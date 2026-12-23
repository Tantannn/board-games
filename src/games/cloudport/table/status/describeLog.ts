import { assertNever } from '@/lib';
import { t } from '../../messages';
import type { LogEvent } from '../../types';

export interface LogLine { readonly who: string | null; readonly text: string }

const line = (who: string | null, text: string): LogLine => ({ who, text });
const berthName = (berth: number): string => 'ABC'.charAt(berth);

export const describeLog = (e: LogEvent): LogLine => {
  switch (e.kind) {
    case 'run': return line(null, t('log.run', { run: e.run }));
    case 'bid': return line(e.player, t('log.bid', { n: e.amount }));
    case 'pass': return line(e.player, t('log.pass'));
    case 'admiral': return line(e.player, t('log.admiral', { n: e.price }));
    case 'buy': return line(e.player, t('log.buy', { cargo: t(`cargo.${e.cargo}`), n: e.price }));
    case 'load': return line(e.player, t('log.load', { list: e.cargos.map((c, i) => `${t(`cargo.${c}`)} @${e.starts[i] ?? 0}`).join(', ') }));
    case 'placeShip': return line(e.player, t('log.placeShip', { cargo: t(`cargo.${e.cargo}`), n: e.cost }));
    case 'placeSpot': return line(e.player, t('log.placeSpot', { spot: t(`spot.${e.spot}`), n: e.cost }));
    case 'skip': return line(e.player, t('log.skip'));
    case 'roll': return line(null, t('log.roll', { list: e.rolls.map((r) => `${t(`cargo.${r.cargo}`)} ${r.die}`).join(', ') }));
    case 'boarded': return line(e.player, t('log.boarded', { cargo: t(`cargo.${e.cargo}`) }));
    case 'navigate': return line(e.player, t('log.navigate', { cargo: t(`cargo.${e.cargo}`), n: e.delta > 0 ? `+${e.delta}` : e.delta }));
    case 'arrive': return line(null, t(e.to === 'dock' ? 'log.arriveDock' : 'log.arriveHangar', { cargo: t(`cargo.${e.cargo}`), berth: berthName(e.berth) }));
    case 'plunder': return line(e.player, t('log.plunder', { cargo: t(`cargo.${e.cargo}`) }));
    case 'pay': return line(e.player, t(`log.pay.${e.reason}`, { n: Math.abs(e.amount) }));
    case 'rise': return line(null, t('log.rise', { cargo: t(`cargo.${e.cargo}`), n: e.value }));
    case 'mortgage': return line(e.player, t('log.mortgage', { cargo: t(`cargo.${e.cargo}`) }));
    case 'redeem': return line(e.player, t('log.redeem', { cargo: t(`cargo.${e.cargo}`) }));
    default: return assertNever(e);
  }
};
