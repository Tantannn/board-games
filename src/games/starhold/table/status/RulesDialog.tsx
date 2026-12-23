import { forwardRef } from 'react';
import { t } from '../../messages';
import { RULE_SECTIONS } from '../../messages/rules';
import { Button } from '@/ui';

// Players -> [8 roles up/down, 9 roles up/down]. `*` = last player also sees the face-down role.
const DISCARDS = [
  { players: 4, eight: '2 / 1', nine: '3 / 1' },
  { players: 5, eight: '1 / 1', nine: '2 / 1' },
  { players: 6, eight: '0 / 1', nine: '1 / 1' },
  { players: 7, eight: '0 / 1*', nine: '0 / 1' },
  { players: 8, eight: null, nine: '0 / 1*' },
] as const;

export const RulesDialog = forwardRef<HTMLDialogElement>((_, ref) => (
  <dialog ref={ref} className="ui-dialog sh-rules" aria-label={t('rulesTitle')}>
    <h2>{t('rulesTitle')}</h2>
    {RULE_SECTIONS.map(({ id, count }) => (
      <details key={id} className="sh-rules-section" open={id === 'turn'}>
        <summary>{t(`rules.${id}.title`)}</summary>
        <ul>
          {Array.from({ length: count }, (_, i) => <li key={i}>{t(`rules.${id}.${i + 1}` as 'rules.turn.1')}</li>)}
        </ul>
        {id === 'round' && (
          <>
            <table className="sh-rules-table">
              <caption>{t('rules.table.title')}</caption>
              <thead>
                <tr><th>{t('rules.table.players')}</th><th>{t('rules.table.eight')}</th><th>{t('rules.table.nine')}</th></tr>
              </thead>
              <tbody>
                {DISCARDS.map((row) => (
                  <tr key={row.players}>
                    <th scope="row">{row.players}</th>
                    <td>{row.eight ?? t('rules.table.needsNine')}</td>
                    <td>{row.nine}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sh-muted">{t('rules.table.note')}</p>
          </>
        )}
      </details>
    ))}
    <form method="dialog" className="ui-dialog-actions">
      <Button type="submit" variant="primary">{t('close')}</Button>
    </form>
  </dialog>
));
RulesDialog.displayName = 'RulesDialog';
