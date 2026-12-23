import { t } from '../../messages';
import type { LogEvent } from '../../types';
import { describeLog } from '../describeLog';
import { LogList } from '@/ui';

const SHOWN = 80;

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

// Newest first, so the latest event is always at the top without scrolling.
export const LogPanel = ({ log, names }: LogPanelProps) => {
  const items = log.map((event, key) => {
    const { who, text } = describeLog(event, names);
    return { key, text, head: event.kind === 'conclave', who: who === null ? null : { id: who, name: names[who] ?? who } };
  }).slice(-SHOWN).reverse();

  return <LogList title={t('log')} items={items} />;
};
