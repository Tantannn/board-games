import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'gain':
    case 'plunder':
    case 'refund': return 'coin';
    case 'challenge': return 'bid';
    case 'lose':
    case 'exile':
    case 'bluff': return 'bad';
    case 'proved':
    case 'blockStands': return 'tick';
    case 'win': return 'fanfare';
    case 'exchange': return 'draw';
    case 'block': return 'bell';
    case 'turn':
    case 'act':
    case 'fizzle': return null;
    default: return null;
  }
};
