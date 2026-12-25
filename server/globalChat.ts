import { randomUUID } from 'node:crypto';
import { canSendNow, GLOBAL_CHAT_HISTORY, GLOBAL_CHAT_NAMESPACE, parseSay, type ChatLine } from '@/lib';

interface ChatSocket {
  emit: (event: 'lines', lines: readonly ChatLine[]) => unknown;
  on: (event: 'say', listener: (payload: unknown) => void) => unknown;
}

interface ChatNamespace {
  emit: (event: 'lines', lines: readonly ChatLine[]) => unknown;
  on: (event: 'connection', listener: (socket: ChatSocket) => void) => unknown;
}

/** The part of socket.io's Server used here. */
export interface SocketServer {
  of: (namespace: string) => ChatNamespace;
}

/** One chat for everyone on this server, beside boardgame.io's per-match chat. */
export const attachGlobalChat = (io: SocketServer): void => {
  const namespace = io.of(GLOBAL_CHAT_NAMESPACE);
  let history: readonly ChatLine[] = [];

  namespace.on('connection', (socket) => {
    let lastAt = 0;
    socket.emit('lines', history);
    socket.on('say', (payload) => {
      const said = parseSay(payload);
      const now = Date.now();
      if (said === null || !canSendNow(lastAt, now)) return;
      lastAt = now;
      const line = { id: randomUUID(), ...said };
      history = [...history, line].slice(-GLOBAL_CHAT_HISTORY);
      namespace.emit('lines', [line]);
    });
  });
};
