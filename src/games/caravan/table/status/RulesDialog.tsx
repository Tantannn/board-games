import { forwardRef } from 'react';
import { t } from '../../messages';
import { Button } from '@/ui';

const KEYS = ['rules.1', 'rules.2', 'rules.3', 'rules.4', 'rules.5', 'rules.6'] as const;

export const RulesDialog = forwardRef<HTMLDialogElement>((_, ref) => (
  <dialog ref={ref} className="ui-dialog" aria-label={t('rules.title')}>
    <h2>{t('rules.title')}</h2>
    <ul>{KEYS.map((k) => <li key={k}>{t(k)}</li>)}</ul>
    <form method="dialog" className="ui-dialog-actions">
      <Button type="submit" variant="primary">{t('close')}</Button>
    </form>
  </dialog>
));
RulesDialog.displayName = 'RulesDialog';
