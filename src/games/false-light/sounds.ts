import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

/** Which sound each log event makes. Null = silent. */
export const sfxFor = (e: LogEvent): SfxName | null => {
  switch (e.kind) {
    case 'dusk':
    case 'dawn':
    case 'voteOpen': return 'bell';
    case 'wake': return 'tick';
    case 'drowned':
    case 'harpooned':
    case 'noWinner': return 'bad';
    case 'teamWins': return 'win';
    case 'voted':
    case 'nobody': return null;
  }
};
