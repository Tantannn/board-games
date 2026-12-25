import { assertNever } from '@/lib';
import { LogList } from '@/ui';
import { t } from '../../messages';
import type { LogEvent } from '../../types';

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

interface LogLine { readonly who: string | null; readonly text: string; readonly head?: boolean }

const describe = (e: LogEvent, nameOf: (id: string) => string): LogLine => {
  switch (e.kind) {
    case 'dusk': return { who: null, text: t('log.dusk'), head: true };
    case 'wake': return { who: null, text: t('night.title', { role: t(`role.${e.role}`) }) };
    case 'dawn': return { who: null, text: t('log.dawn'), head: true };
    case 'voteOpen': return { who: null, text: t('log.voteOpen'), head: true };
    case 'voted': return { who: e.player, text: t('log.voted', { name: nameOf(e.target) }) };
    case 'drowned': return { who: e.player, text: t('log.drowned') };
    case 'harpooned': return { who: e.player, text: t('log.harpooned', { name: nameOf(e.by) }) };
    case 'nobody': return { who: null, text: t('log.nobody') };
    case 'teamWins': return { who: null, text: t(`win.${e.team}`), head: true };
    case 'noWinner': return { who: null, text: t('log.noWinner'), head: true };
    default: return assertNever(e);
  }
};

// Newest first, so the latest event is always at the top without scrolling.
export const LogPanel = ({ log, names }: LogPanelProps) => {
  const nameOf = (id: string): string => names[id] ?? id;
  const items = log.map((event, key) => {
    const { who, text, head = false } = describe(event, nameOf);
    return { key, text, head, who: who === null ? null : { id: who, name: nameOf(who) } };
  }).reverse();

  return <LogList title={t('log')} items={items} />;
};
