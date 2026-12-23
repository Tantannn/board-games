import { useContext, useEffect, useState } from 'react';
import { Button } from '../controls/Button';
import { InviteContext } from './inviteContext';

const RESET_MS = 2000;

/** Shows the room code and copies the invite link; renders nothing outside a room. */
export const InviteButton = () => {
  const invite = useContext(InviteContext);

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), RESET_MS);
    return () => window.clearTimeout(id);
  }, [copied]);

  if (!invite) return null;

  const copy = async () => {
    try {
      // navigator.clipboard is undefined on plain http (LAN play).
      await navigator.clipboard.writeText(invite.url);
      setCopied(true);
    } catch {
      window.prompt(invite.failedLabel, invite.url);
    }
  };

  return (
    <Button size="sm" title={invite.copyLabel} onClick={() => void copy()}>
      <span aria-live="polite">{copied ? invite.copiedLabel : `${invite.roomLabel} ${invite.code}`}</span>
    </Button>
  );
};
