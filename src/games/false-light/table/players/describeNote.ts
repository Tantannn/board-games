import { assertNever } from '@/lib';
import type { Role } from '../../constants';
import { t } from '../../messages';
import type { Note } from '../../types';

/** Turns a private night note (ids only) into text. */
export const describeNote = (n: Note, names: Readonly<Record<string, string>>): string => {
  const who = (id: string): string => names[id] ?? id;
  const list = (ids: readonly string[]): string => ids.map(who).join(', ');
  const role = (r: Role): string => t(`role.${r}`);
  switch (n.kind) {
    case 'copied': return t('note.copied', { name: who(n.player), role: role(n.role) });
    case 'pack': return n.players.length === 0 ? t('note.packAlone') : t('note.pack', { names: list(n.players) });
    case 'wreckers': return n.players.length === 0 ? t('note.wreckersNone') : t('note.wreckers', { names: list(n.players) });
    case 'ringers': return n.players.length === 0 ? t('note.ringersAlone') : t('note.ringers', { names: list(n.players) });
    case 'sawPlayer': return t('note.sawPlayer', { name: who(n.player), role: role(n.role) });
    case 'sawTide': return t('note.sawTide', { n: n.slot + 1, role: role(n.role) });
    case 'stole': return t('note.stole', { name: who(n.player), role: role(n.role) });
    case 'swapped': return t('note.swapped', { a: who(n.a), b: who(n.b) });
    case 'drifted': return t('note.drifted', { n: n.slot + 1 });
    case 'ownCard': return t('note.ownCard', { role: role(n.role) });
    default: return assertNever(n);
  }
};
