import path from 'node:path';
import serve from 'koa-static';
import { Origins, Server } from 'boardgame.io/server';
import { GAMES } from '@/games/serverGames';
import { randomUUID } from 'node:crypto';
import { log, randomRoomCode } from '@/lib';

const PORT = Number(process.env.PORT ?? 8000);
const extraOrigins = process.env.ALLOWED_ORIGINS?.split(',').filter(Boolean) ?? [];

const server = Server({
  games: GAMES,
  // Short, typeable room codes. Seat secrets stay long (generateCredentials defaults to uuid).
  uuid: () => randomRoomCode(),
  generateCredentials: () => randomUUID(),
  origins: [Origins.LOCALHOST_IN_DEVELOPMENT, ...extraOrigins],
});

// Serve the built client from the same service (one free deploy, see ADR 0001).
server.app.use(serve(path.resolve('dist')));

void server.run(PORT, () => log.info(`Board game server on :${PORT}`));
