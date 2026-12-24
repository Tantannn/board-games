import { useEffect, useRef, useState, type ComponentType } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { EmoteContext, isEmote, type Emote, type EmoteEvent, type EmoteInfo } from './emoteContext';

const MIN_GAP_MS = 1200;

interface Labels {
  readonly openLabel: string;
  readonly senderLabel: (sender: string) => string;
}

const toEvent = (m: { id: string; sender: string; payload: unknown }): EmoteEvent | null => {
  const p = m.payload;
  if (typeof p !== 'object' || p === null || !('emote' in p) || !isEmote(p.emote)) return null;
  return { id: m.id, sender: m.sender, emote: p.emote, at: Date.now() };
};

/** Feeds boardgame.io's built-in chat channel to the table as emote-only reactions (no free text). */
export const withEmotes = (Board: ComponentType<BoardProps>, labels: () => Labels): ComponentType<BoardProps> => {
  const Wrapped = (props: BoardProps) => {
    const { chatMessages, sendChatMessage } = props;

    const seen = useRef<number | null>(null);
    const lastSent = useRef(0);

    const [events, setEvents] = useState<readonly EmoteEvent[]>([]);

    // Skip history that existed at mount; show only what arrives afterwards.
    useEffect(() => {
      seen.current ??= chatMessages.length;
      const fresh = chatMessages.slice(seen.current).map(toEvent).filter((e): e is EmoteEvent => e !== null);
      seen.current = chatMessages.length;
      if (fresh.length > 0) setEvents((prev) => [...prev, ...fresh].slice(-20));
    }, [chatMessages]);

    const info: EmoteInfo = {
      me: props.playerID ?? null,
      events,
      connected: props.isConnected,
      send: (emote: Emote) => {
        if (!props.isConnected) return;
        const now = Date.now();
        if (now - lastSent.current < MIN_GAP_MS) return;
        lastSent.current = now;
        sendChatMessage({ emote });
      },
      ...labels(),
    };

    return <EmoteContext.Provider value={info}><Board {...props} /></EmoteContext.Provider>;
  };
  return Wrapped;
};
