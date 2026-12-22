import { useEffect, useRef, useState } from 'react';

const RESEND_MS = 1000;

/** Calls `send` every second while `pending`. The latest `send` is used without restarting the timer. */
export const useResend = (pending: boolean, send: () => void) => {
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });
  useEffect(() => {
    if (!pending) return undefined;
    const id = setInterval(() => latest.current(), RESEND_MS);
    return () => clearInterval(id);
  }, [pending]);
};

// boardgame.io drops a move sent from a stale state ("invalid stateID") when another player
// acted at the same moment. Remember what I asked for and resend until the server state agrees.
export const useReadyIntent = (isReady: boolean, phaseKey: string, send: (ready: boolean) => void) => {
  const [intent, setIntent] = useState<{ readonly ready: boolean; readonly phaseKey: string } | null>(null);

  const pending = intent !== null && intent.phaseKey === phaseKey && intent.ready !== isReady;

  useResend(pending, () => {
    if (intent) send(intent.ready);
  });

  const request = (ready: boolean) => {
    setIntent({ ready, phaseKey });
    send(ready);
  };

  return { request, pending, wantsReady: pending ? intent.ready : isReady };
};
