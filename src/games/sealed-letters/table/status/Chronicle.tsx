import { useRef } from 'react';
import { Button } from '@/ui';
import { t } from '../../messages';
import type { LogEvent } from '../../types';
import { describeLog } from './describeLog';
import { LogPanel } from './LogPanel';

const RECENT = 5;

interface ChronicleProps {
  readonly log: readonly LogEvent[];
  readonly names: Readonly<Record<string, string>>;
}

/** The latest events, always visible on the mat; the full letter book opens in a dialog. */
export const Chronicle = ({ log, names }: ChronicleProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  const recent = log.slice(-RECENT).reverse();

  return (
    <div data-tour="log" className="sl-chronicle">
      <div className="sl-chronicle-head">
        <span className="sl-label">{t('chronicle')}</span>
        <Button size="sm" onClick={() => dialog.current?.showModal()}>{t('chronicleAll')}</Button>
      </div>
      <ol className="sl-chronicle-list" aria-live="polite">
        {recent.map((e, i) => {
          const { who, text } = describeLog(e, names);
          return (
            <li key={log.length - i} className={e.kind === 'round' ? 'sl-chronicle-head-line' : ''}>
              {who !== null && <strong className={`tb-who tb-p${who}`}>{names[who] ?? who} </strong>}{text}
            </li>
          );
        })}
      </ol>
      <dialog ref={dialog} className="ui-dialog">
        <LogPanel log={log} names={names} />
        <form method="dialog" className="ui-dialog-actions"><Button type="submit" variant="primary">{t('close')}</Button></form>
      </dialog>
    </div>
  );
};
