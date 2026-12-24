import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.key) {
    case 'play': return 'tick';
    case 'chapter': return 'bell';
    case 'battle':
    case 'unrest': return 'bad';
    case 'tax':
    case 'score': return 'coin';
    case 'secure':
    case 'declare': return 'win';
    default: return null;
  }
};
