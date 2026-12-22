import type { SfxName } from '@/lib';
import type { LogEvent } from './types';

// Offers, deals and phase changes already chime from the alerts; add the rest here.
export const sfxFor = (e: LogEvent): SfxName | null => (e.kind === 'income' ? 'coin' : null);
