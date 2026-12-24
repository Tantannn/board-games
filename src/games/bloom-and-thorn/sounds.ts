import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'place': return 'draw';
    case 'open':
    case 'raise': return 'bid';
    case 'flip': return e.disc === 'thorn' ? 'bad' : 'tick';
    case 'success': return 'win';
    case 'fail':
    case 'lose':
    case 'out': return 'bad';
    case 'win': return 'fanfare';
    case 'round':
    case 'pass':
    case 'challenger': return null;
  }
};
