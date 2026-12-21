import { forwardRef } from 'react';
import { t } from '../../messages';
import { Button } from '@/ui';

export const RulesDialog = forwardRef<HTMLDialogElement>((_, ref) => (
  <dialog ref={ref} className="ui-dialog" aria-label={t('rulesTitle')}>
    <h2>{t('rulesTitle')}</h2>
    <p>{t('rulesBody1')}</p>
    <p>{t('rulesBody2')}</p>
    <p>{t('rulesBody3')}</p>
    <h3>{t('rulesWinTitle')}</h3>
    <ul>
      {(['rulesWin1', 'rulesWin2', 'rulesWin3', 'rulesWin4', 'rulesWin5'] as const).map((k) => <li key={k}>{t(k)}</li>)}
    </ul>
    <form method="dialog" className="ui-dialog-actions">
      <Button type="submit" variant="primary">{t('close')}</Button>
    </form>
  </dialog>
));
RulesDialog.displayName = 'RulesDialog';
