import { useEffect, useState } from 'react';

const RESEND_MS = 1000;

// boardgame.io drops a move sent from a stale state ("invalid stateID") when another player
// acted at the same moment. Remember what I asked for and resend until the server state agrees.
export const useReadyIntent = (isReady: boolean, phaseKey: string, send: (ready: boolean) => void) => {
  const [intent, setIntent] = useState<{ readonly ready: boolean; readonly phaseKey: string } | null>(null);

  const pending = intent !== null && intent.phaseKey === phaseKey && intent.ready !== isReady;

  useEffect(() => {
    if (!pending) return undefined;
    const id = setInterval(() => send(intent.ready), RESEND_MS);
    return () => clearInterval(id);
  }, [pending, intent, send]);

  const request = (ready: boolean) => {
    setIntent({ ready, phaseKey });
    send(ready);
  };

  return { request, pending, wantsReady: pending ? intent.ready : isReady };
};
