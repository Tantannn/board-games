import { useEffect, useState } from 'react';
import { t } from '../../messages';
import { Button } from '@/ui';

type CopyState = 'idle' | 'copied' | 'failed';

const RESET_MS = 2000;

interface CopyButtonProps {
  readonly text: string;
  readonly label: 'copyLink' | 'copyCode';
  readonly size?: 'sm' | 'md';
}

// One copy action with its own "Copied!" feedback and failure message.
const CopyButton = ({ text, label, size = 'md' }: CopyButtonProps) => {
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
      <Button size={size} onClick={() => void copy()}>
        <span aria-live="polite">{t(state === 'copied' ? 'copied' : label)}</span>
      </Button>
      {state === 'failed' && <p role="alert" className="lobby-error">{t('copyFailed')}</p>}
    </>
  );
};

export const CopyLink = ({ url, code }: { readonly url: string; readonly code: string }) => (
  <div className="lobby-field">
    <p className="lobby-room-code">
      {t('roomCode')} <strong>{code}</strong> <CopyButton text={code} label="copyCode" size="sm" />
    </p>
    <label htmlFor="invite-link">{t('shareLink')}</label>
    <div className="lobby-row">
      <input id="invite-link" className="lobby-input" readOnly value={url} onFocus={(e) => e.target.select()} />
      <CopyButton text={url} label="copyLink" />
    </div>
  </div>
);
