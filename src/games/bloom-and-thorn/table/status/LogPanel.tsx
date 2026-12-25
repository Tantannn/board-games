import { LogList } from '@/ui';
import { t } from '../../messages';
import type { LogEvent } from '../../types';
import { describeLog } from './describeLog';

const SHOWN = 100;

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

// Newest first, so the latest event is always at the top without scrolling.
export const LogPanel = ({ log, names }: LogPanelProps) => {
  const items = log.map((event, key) => {
    const { who, text } = describeLog(event, names);
    return { key, text, head: event.kind === 'round', who: who === null ? null : { id: who, name: names[who] ?? who } };
  }).slice(-SHOWN).reverse();

  return <div data-tour="log"><LogList title={`📖 ${t('log')}`} items={items} /></div>;
};
