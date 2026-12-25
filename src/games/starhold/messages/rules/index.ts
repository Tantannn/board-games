import { en } from './en';

export const rulesMessages = en;

/** Section ids with their paragraph counts, in display order. */
export const RULE_SECTIONS = [
  { id: 'setup', count: 3 },
  { id: 'round', count: 4 },
  { id: 'turn', count: 6 },
  { id: 'players', count: 3 },
  { id: 'end', count: 6 },
] as const;
