import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { GLOBAL_CHAT_NAMESPACE, mergeLines, type ChatLine } from '@/lib';
import type { ChatFeed } from './ChatBox';

export interface GlobalChatConfig {
  readonly serverUrl: string;
  readonly name: string;
}

interface Received {
  readonly lines: readonly ChatLine[];
  /** How many lines were already there on the first connect; null before it. */
  readonly old: number | null;
}

/** Live link to the server-wide chat for as long as the caller is mounted. */
export const useGlobalChat = ({ serverUrl, name }: GlobalChatConfig): ChatFeed => {
  const socket = useRef<Socket | null>(null);

  const [received, setReceived] = useState<Received>({ lines: [], old: null });
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const link = io(`${serverUrl}${GLOBAL_CHAT_NAMESPACE}`);
    socket.current = link;
    link.on('connect', () => setConnected(true));
    link.on('disconnect', () => setConnected(false));
    link.on('lines', (incoming: readonly ChatLine[]) => {
      setReceived((r) => ({ lines: mergeLines(r.lines, incoming), old: r.old ?? incoming.length }));
    });
    return () => {
      link.disconnect();
      socket.current = null;
    };
  }, [serverUrl]);

  return {
    lines: received.lines,
    old: received.old ?? 0,
    me: name,
    connected,
    nameOf: (sender) => sender,
    onSend: (text) => socket.current?.emit('say', { name, text }),
  };
};
