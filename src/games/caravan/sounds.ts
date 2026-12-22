import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'draw':
    case 'broker': return 'draw';
    case 'bell':
    case 'ring':
    case 'trackFull': return 'bell';
    case 'bid': return 'bid';
    case 'won': return 'win';
    case 'setback': return 'bad';
    case 'seasonEnd': return 'fanfare';
    case 'noSale':
    case 'seasonStart': return 'tick';
    case 'pass':
    case 'stuck': return null;
    default: return null;
  }
};
