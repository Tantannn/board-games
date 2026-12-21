import { t } from '../messages';
import type { LogEvent } from '../types';
import { describeLog } from './describeLog';

interface LogPanelProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

export const LogPanel = ({ log, names }: LogPanelProps) => (
  <section className="nm-panel nm-log">
    <h3>{t('log')}</h3>
    {log.slice(-6).map((e, k) => <p key={k}>{describeLog(e, names)}</p>)}
  </section>
);
