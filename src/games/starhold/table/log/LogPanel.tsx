import { Collapsible } from '@/ui';
import { slotOf } from '../../constants';
import { t } from '../../messages';
import type { LogEvent } from '../../types';
import { describeLog } from './describeLog';
import { logIcon, toastMeta } from '../cards/roleIcons';

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

const LOG_LIMIT = 60;

// Newest first. Round starts and role calls are headers so each turn reads as a block.
export const LogPanel = ({ log, names }: LogPanelProps) => {
  const nm = (id: string) => names[id] ?? id;
  const start = Math.max(0, log.length - LOG_LIMIT);
  const recent = log.slice(start).map((e, i) => ({ e, key: start + i })).reverse();

  return (
    <Collapsible title={t('log')} className="sh-panel">
      <ol className="sh-log" data-tour="log">
        {recent.map(({ e, key }) => {
          const role = toastMeta(e)?.role ?? null;
          const header = e.kind === 'called' || e.kind === 'draft';
          return (
            <li key={key} className={`sh-log-row sh-log-${e.kind} ${header ? 'sh-log-head' : ''}`}>
              <span className="sh-log-icon" aria-hidden="true">{logIcon(e)}</span>
              {role !== null && <span className="sh-log-role">{t('roleBadge', { n: slotOf(role) })}</span>}
              <span>{describeLog(e, nm)}</span>
            </li>
          );
        })}
      </ol>
    </Collapsible>
  );
};
