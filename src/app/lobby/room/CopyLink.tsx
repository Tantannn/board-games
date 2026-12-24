import { useEffect, useState } from 'react';
import { t } from '../../messages';
import { Button } from '@/ui';

type CopyState = 'idle' | 'copied' | 'failed';

const RESET_MS = 2000;

interface CopyButtonProps {
  readonly text: string;
  readonly label: 'copyLink' | 'copyCode';
}

// One copy action with its own "Copied!" feedback and failure message.
const CopyButton = ({ text, label }: CopyButtonProps) => {
  const [state, setState] = useState<CopyState>('idle');

  useEffect(() => {
    if (state !== 'copied') return;
    const id = window.setTimeout(() => setState('idle'), RESET_MS);
    return () => window.clearTimeout(id);
  }, [state]);

  const copy = async () => {
    try {
      // navigator.clipboard is undefined on plain http (LAN play); the throw lands in catch.
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  };

  return (
    <>
      <Button className={state === 'copied' ? 'rm-copy rm-copied' : 'rm-copy'} onClick={() => void copy()}>
        <span aria-live="polite">{t(state === 'copied' ? 'copied' : label)}</span>
      </Button>
      {state === 'failed' && <p role="alert" className="lobby-error rm-copy-error">{t('copyFailed')}</p>}
    </>
  );
};

/** The room code and the link to send to friends. */
export const CopyLink = ({ url, code }: { readonly url: string; readonly code: string }) => (
  <div className="rm-invite">
    <div className="rm-code-box">
      <div>
        <span className="rm-eyebrow">{t('roomCodeLabel')}</span>
        <strong className="rm-code">{code}</strong>
      </div>
      <CopyButton text={code} label="copyCode" />
    </div>
    <div className="rm-field">
      <label htmlFor="invite-link" className="rm-label">{t('shareLink')}</label>
      <div className="rm-link">
        <input id="invite-link" className="rm-link-input" readOnly value={url} onFocus={(e) => e.target.select()} />
        <CopyButton text={url} label="copyLink" />
      </div>
    </div>
  </div>
);
