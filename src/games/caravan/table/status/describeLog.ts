import { assertNever } from '@/lib';
import { t, tileName } from '../../messages';
import type { LogEvent } from '../../types';

type Name = (id: string) => string;

export const describeLog = (e: LogEvent, nm: Name): string => {
  switch (e.kind) {
    case 'seasonStart': return t('log.seasonStart', { season: e.season, name: nm(e.first) });
    case 'draw': return t('log.draw', { name: nm(e.player), tile: tileName(e.tile) });
    case 'bell': return t('log.bell', { name: nm(e.player), slot: e.slot, of: e.of });
    case 'ring': return t('log.ring', { name: nm(e.player) });
    case 'bid': return t('log.bid', { name: nm(e.player), seal: e.seal });
    case 'pass': return t('log.pass', { name: nm(e.player) });
    case 'won': return t('log.won', { name: nm(e.player), tiles: e.tiles, seal: e.seal });
    case 'noSale': return t('log.noSale');
    case 'broker': return t('log.broker', { name: nm(e.player), n: e.tiles.length, tiles: e.tiles.map(tileName).join(', ') });
    case 'setback': return t('log.setback', { name: nm(e.player), tile: tileName(e.tile), lost: e.lost });
    case 'trackFull': return t('log.trackFull');
    case 'seasonEnd': return t('log.seasonEnd', { season: e.season });
    case 'stuck': return t('log.stuck');
    default: return assertNever(e);
  }
};
