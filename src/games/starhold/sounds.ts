import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'eliminated':
    case 'skipped':
    case 'hacked':
    case 'hijacked':
    case 'destroyed':
    case 'taxed': return 'bad';
    case 'built': return 'draw';
    case 'income':
    case 'tariff':
    case 'consul':
    case 'refund': return 'coin';
    case 'complete': return 'win';
    case 'called':
    case 'draft':
    case 'chip':
    case 'chipGiven': return 'tick';
    default: return null;
  }
};
