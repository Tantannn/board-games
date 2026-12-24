import { useState } from 'react';
import { t } from '../messages';
import type { LogEvent } from '../types';
import { describeLog } from './describeLog';
import { groupLog, type LogEntry } from './logGroups';

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

const Line = ({ entry, names }: { entry: LogEntry; names: Readonly<Record<string, string>> }) => {
  const line = describeLog(entry.event, names);
  return (
    <li className={`nm-log-line nm-log-${line.tone}`}>
      <span className="nm-log-icon" aria-hidden="true">{line.icon}</span>
      <span>
        {line.who !== null && (
          <strong className={`nm-owner-${line.who} nm-log-who`}>{names[line.who] ?? line.who} </strong>
        )}
        {line.text}
      </span>
    </li>
  );
};

// Newest night first, and newest event first inside it.
export const LogPanel = ({ log, names }: LogPanelProps) => {
  const [keyOnly, setKeyOnly] = useState(false);

  const nights = groupLog(log).reverse();

  return (
    <section className="nm-panel nm-log" data-tour="log">
      <div className="nm-log-top">
        <h3>{t('log')}</h3>
        <label className="nm-muted">
          <input type="checkbox" checked={keyOnly} onChange={(e) => setKeyOnly(e.target.checked)} /> {t('log.keyOnly')}
        </label>
      </div>
      <div className="nm-log-list">
        {nights.map((n) => (
          <div key={n.night} className="nm-log-night">
            <h4>{t('log.night', { n: n.night })}</h4>
            <ul>
              {[...n.entries].reverse()
                .filter((e) => !keyOnly || describeLog(e.event, names).tone !== 'minor')
                .map((e) => <Line key={e.index} entry={e} names={names} />)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
