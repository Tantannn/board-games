import type { SfxName } from '@/lib';
import type { LogEvent } from '../types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'build':
    case 'revive': return 'tick';
    case 'stage': return 'bell';
    case 'scrap':
    case 'earn':
    case 'trade': return 'coin';
    case 'epoch': return 'draw';
    case 'conflict': return e.result === 'win' ? 'win' : 'bad';
    default: return null;
  }
};
