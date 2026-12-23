import { useEffect, useState } from 'react';
import { t } from '../../messages';
import { Button } from '@/ui';

type CopyState = 'idle' | 'copied' | 'failed';

const LABEL = { idle: 'copyLink', copied: 'copied', failed: 'copyLink' } as const;
const RESET_MS = 2000;

export const CopyLink = ({ url, code }: { readonly url: string; readonly code: string }) => {
  const [state, setState] = useState<CopyState>('idle');

  useEffect(() => {
    if (state !== 'copied') return;
    const id = window.setTimeout(() => setState('idle'), RESET_MS);
    return () => window.clearTimeout(id);
  }, [state]);

  const copy = async () => {
    try {
      // navigator.clipboard is undefined on plain http (LAN play); the throw lands in catch.
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch {
      setState('failed');
    }
  };

  return (
    <div className="lobby-field">
      <p className="lobby-room-code">{t('roomCode')} <strong>{code}</strong></p>
      <label htmlFor="invite-link">{t('shareLink')}</label>
      <div className="lobby-row">
        <input id="invite-link" className="lobby-input" readOnly value={url} onFocus={(e) => e.target.select()} />
        <Button onClick={() => void copy()}>
          <span aria-live="polite">{t(LABEL[state])}</span>
        </Button>
      </div>
      {state === 'failed' && <p role="alert" className="lobby-error">{t('copyFailed')}</p>}
    </div>
  );
};
