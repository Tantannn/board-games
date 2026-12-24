import { useState } from 'react';
import { t } from '../../messages';
import type { LogEvent } from '../../types';
import { describeLog } from './describeLog';
import { groupLog, type LogBlock, type LogEntry } from './logGroups';

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

const Line = ({ entry, names }: { entry: LogEntry; names: Readonly<Record<string, string>> }) => {
  const line = describeLog(entry.event);
  return (
    <li className={`cv-log-line cv-log-${line.tone}`}>
      <span className="cv-log-icon" aria-hidden="true">{line.icon}</span>
      <span>
        {line.who !== null && (
          <strong className={`cv-p${Number(line.who) % 8} cv-log-who`}>{names[line.who] ?? line.who} </strong>
        )}
        {line.text}
      </span>
    </li>
  );
};

const keep = (entry: LogEntry, keyOnly: boolean): boolean => !keyOnly || describeLog(entry.event).tone !== 'minor';

const blockEntries = (block: LogBlock): LogEntry[] => (block.kind === 'single' ? [block.entry] : block.entries);

// Newest first, so the latest event is always at the top without scrolling.
export const LogPanel = ({ log, names }: LogPanelProps) => {
  const [keyOnly, setKeyOnly] = useState(false);

  const seasons = groupLog(log).reverse();

  return (
    <section className="cv-panel" data-tour="log">
      <div className="cv-market-head">
        <h3>{t('log')}</h3>
        <label className="cv-muted">
          <input type="checkbox" checked={keyOnly} onChange={(e) => setKeyOnly(e.target.checked)} /> {t('log.keyOnly')}
        </label>
      </div>
      <div className="cv-log">
        {seasons.map((s) => (
          <div key={s.season} className="cv-log-season">
            <h4 className="cv-log-head">
              {t('log.seasonHeader', { season: s.season })}
              {s.first && <Line entry={s.first} names={names} />}
            </h4>
            {[...s.blocks].reverse().map((block) => {
              const entries = blockEntries(block).filter((e) => keep(e, keyOnly));
              if (entries.length === 0) return null;
              const first = blockEntries(block)[0];
              return (
                <ul key={first?.index} className={`cv-log-block ${block.kind === 'auction' ? 'cv-log-auction' : ''}`}>
                  {entries.map((e) => <Line key={e.index} entry={e} names={names} />)}
                </ul>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
};
