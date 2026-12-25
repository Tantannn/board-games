interface GameSocket { emit: (event: string, ...args: unknown[]) => unknown }

/** The part of socket.io's Server used here. */
export interface GameSocketServer {
  of: (namespace: string) => { use: (middleware: (socket: GameSocket, next: () => void) => void) => unknown };
}

/** boardgame.io's messages: `update` and `patch` end with the move log, `sync` carries it inside its info. */
export const withoutLog = (event: string, args: readonly unknown[]): unknown[] => {
  if (event === 'update' || event === 'patch') return [...args.slice(0, -1), []];
  if (event !== 'sync') return [...args];
  const [matchID, info] = args;
  return [matchID, { ...(info as object), log: [] }];
};

/**
 * `redact` hides a move's arguments but still tells every client who moved, which gives away roles in games where
 * players act in secret. No screen uses this log (games keep their own in G), so it never leaves the server.
 */
export const hideMoveLog = (io: GameSocketServer, gameNames: readonly string[]): void => {
  for (const name of gameNames) {
    io.of(name).use((socket, next) => {
      const emit = socket.emit.bind(socket);
      socket.emit = (event, ...args) => emit(event, ...withoutLog(event, args));
      next();
    });
  }
};
