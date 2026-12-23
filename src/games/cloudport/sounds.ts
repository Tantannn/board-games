import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'bid': return 'bid';
    case 'admiral': return 'win';
    case 'placeShip':
    case 'placeSpot':
    case 'boarded': return 'tick';
    case 'roll': return 'draw';
    case 'arrive': return e.to === 'dock' ? 'bell' : 'bad';
    case 'plunder': return 'bad';
    case 'pay':
    case 'buy': return 'coin';
    default: return null;
  }
};
