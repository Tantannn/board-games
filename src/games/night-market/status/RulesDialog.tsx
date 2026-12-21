import { useRef } from 'react';
import { COMPLETE_RATE, NIGHTS, PARTIAL_RATE, VENDOR_ICON, VENDOR_TARGET, VENDOR_TYPES, VENDORS_PER_NIGHT } from '../constants';
import { t } from '../messages';

const RULE_KEYS = ['rules.1', 'rules.2', 'rules.3', 'rules.4', 'rules.5', 'rules.6', 'rules.7'] as const;
const RULE_VARS = { nights: NIGHTS, vendors: VENDORS_PER_NIGHT, complete: COMPLETE_RATE, partial: PARTIAL_RATE };

// Native <dialog>: modal focus trap, Esc to close, focus returns to the opener.
export const RulesDialog = () => {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className="nm-btn" onClick={() => ref.current?.showModal()}>📖 {t('rules')}</button>
      <dialog ref={ref} className="nm-dialog" aria-labelledby="nm-rules-title">
        <h2 id="nm-rules-title">{t('rules.title')}</h2>
        <ol className="nm-rules">
          {RULE_KEYS.map((k) => <li key={k}>{t(k, RULE_VARS)}</li>)}
        </ol>
        <table className="nm-sets">
          <thead><tr><th>{t('food')}</th><th>{t('setSize')}</th></tr></thead>
          <tbody>
            {VENDOR_TYPES.map((v) => (
              <tr key={v}><td>{VENDOR_ICON[v]} {t(`vendor.${v}`)}</td><td>{VENDOR_TARGET[v]}</td></tr>
            ))}
          </tbody>
        </table>
        <form method="dialog">
          <button type="submit" className="nm-primary">{t('close')}</button>
        </form>
      </dialog>
    </>
  );
};
