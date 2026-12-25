import path from 'node:path';
import serve from 'koa-static';
import { Origins, Server } from 'boardgame.io/server';
import { GAMES } from '@/games/serverGames';
import { randomUUID } from 'node:crypto';
import { log, randomRoomCode } from '@/lib';
import { attachGlobalChat, type SocketServer } from './globalChat';
import { hideInitialState } from './hideInitialState';
import { hideMoveLog, type GameSocketServer } from './hideMoveLog';

const PORT = Number(process.env.PORT ?? 8000);
const extraOrigins = process.env.ALLOWED_ORIGINS?.split(',').filter(Boolean) ?? [];

const server = Server({
  games: GAMES,
  // Short, typeable room codes. Seat secrets stay long (generateCredentials defaults to uuid).
  uuid: () => randomRoomCode(),
  generateCredentials: () => randomUUID(),
  origins: [Origins.LOCALHOST_IN_DEVELOPMENT, ...extraOrigins],
});

hideInitialState(server.db);

// A move that throws is rejected inside boardgame.io's queue; without this it would end every match on the server.
process.on('unhandledRejection', (reason) => log.error('Unhandled rejection', reason));

// boardgame.io's transport sets app._io (socket.io) when Server() is created, but does not type it.
const { _io: io } = server.app as unknown as { readonly _io: SocketServer & GameSocketServer };
attachGlobalChat(io);
hideMoveLog(io, GAMES.flatMap(({ name }) => name ?? []));

// Serve the built client from the same service (one free deploy, see ADR 0001).
server.app.use(serve(path.resolve('dist')));

void server.run(PORT, () => log.info(`Board game server on :${PORT}`));
