import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'play':
    case 'pair': return 'draw';
    case 'bid': return 'bid';
    case 'price': return 'tick';
    case 'sold': return 'coin';
    case 'closed': return 'bell';
    default: return null;
  }
};
