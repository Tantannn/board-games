import { assertNever } from '@/lib';
import { TILES } from '../../constants';
import { t, tileName } from '../../messages';
import type { LogEvent } from '../../types';

export type LogTone = 'minor' | 'normal' | 'big';

export interface LogLine {
  /** Seat id of the actor, shown in their colour; null for table-wide events. */
  readonly who: string | null;
  readonly icon: string;
  readonly text: string;
  readonly tone: LogTone;
}

export const describeLog = (e: LogEvent): LogLine => {
  switch (e.kind) {
    case 'seasonStart': return { who: e.first, icon: '🧭', text: t('log.first'), tone: 'normal' };
    case 'draw': return { who: e.player, icon: TILES[e.tile].icon, text: t('log.draw', { tile: tileName(e.tile) }), tone: 'minor' };
    case 'bell': return { who: e.player, icon: '🔔', text: t('log.bell', { slot: e.slot, of: e.of }), tone: 'normal' };
    case 'ring': return { who: e.player, icon: '🛎️', text: t('log.ring'), tone: 'normal' };
    case 'bid': return { who: e.player, icon: '🏷️', text: t('log.bid', { seal: e.seal }), tone: 'normal' };
    case 'pass': return { who: e.player, icon: '💤', text: t('log.pass'), tone: 'minor' };
    case 'won': return { who: e.player, icon: '🏆', text: t('log.won', { tiles: e.tiles, seal: e.seal }), tone: 'big' };
    case 'noSale': return { who: null, icon: '🕸️', text: t('log.noSale'), tone: 'normal' };
    case 'broker': return {
      who: e.player, icon: '🤝', tone: 'normal',
      text: t('log.broker', { n: e.tiles.length, tiles: e.tiles.map(tileName).join(', ') }),
    };
    case 'setback': return {
      who: e.player, icon: TILES[e.tile].icon, tone: 'big',
      text: t('log.setback', { tile: tileName(e.tile), lost: e.lost }),
    };
    case 'trackFull': return { who: null, icon: '🏁', text: t('log.trackFull'), tone: 'big' };
    case 'seasonEnd': return { who: null, icon: '📜', text: t('log.seasonEnd', { season: e.season }), tone: 'big' };
    case 'stuck': return { who: null, icon: '⚠️', text: t('log.stuck'), tone: 'normal' };
    default: return assertNever(e);
  }
};
