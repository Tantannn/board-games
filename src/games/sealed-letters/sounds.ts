import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'round': return 'bell';
    case 'play': return 'tick';
    case 'guardHit':
    case 'out': return 'bad';
    case 'token': return 'coin';
    case 'win': return 'fanfare';
    case 'chancellor': return 'draw';
    case 'showdown': return 'bid';
    default: return null;
  }
};
