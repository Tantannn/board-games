import { useContext, useEffect, useState } from 'react';
import { EmoteContext } from './emoteContext';

export const EMOTE_SHOW_MS = 4000;

/** The seat's latest reaction, floating beside its name; renders nothing otherwise. */
export const EmoteBubble = ({ seat }: { readonly seat: string }) => {
  const info = useContext(EmoteContext);

  const [expired, setExpired] = useState<string | null>(null);

  const latest = info?.events.filter((e) => e.sender === seat).at(-1);
  const id = latest?.id;
  const at = latest?.at;

  useEffect(() => {
    if (id === undefined || at === undefined) return undefined;
    const timer = window.setTimeout(() => setExpired(id), Math.max(0, at + EMOTE_SHOW_MS - Date.now()));
    return () => window.clearTimeout(timer);
  }, [id, at]);

  return (
    <span className="ui-emote-anchor" role="status">
      {latest && latest.id !== expired && <span key={latest.id} className="ui-emote-bubble"><span className="ui-emote-move" data-emote={latest.emote}>{latest.emote}</span></span>}
    </span>
  );
};
