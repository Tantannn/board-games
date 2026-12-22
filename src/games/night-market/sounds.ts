import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

// Offers, deals and phase changes already chime from the alerts; add the rest here.
export const sfxFor = (e: LogEvent): SfxName | null => {
  if (e.kind === 'income') return 'coin';
  if (e.kind === 'claimed') return 'tick';
  if (e.kind === 'placed') return 'tick';
  return null;
};
