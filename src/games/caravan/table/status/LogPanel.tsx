import { t } from '../../messages';
import type { LogEvent } from '../../types';
import { describeLog } from './describeLog';

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

// Newest first.
export const LogPanel = ({ log, names }: LogPanelProps) => (
  <section className="cv-panel">
    <h3>{t('log')}</h3>
    <ol className="cv-log">
      {log.map((e, i) => ({ e, i })).reverse().map(({ e, i }) => (
        <li key={i}>{describeLog(e, (id) => names[id] ?? id)}</li>
      ))}
    </ol>
  </section>
);
