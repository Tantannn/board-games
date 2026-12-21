import path from 'node:path';
import serve from 'koa-static';
import { Origins, Server } from 'boardgame.io/server';
import { GAMES } from '../src/games/serverGames';

const PORT = Number(process.env.PORT ?? 8000);
const extraOrigins = process.env.ALLOWED_ORIGINS?.split(',').filter(Boolean) ?? [];

const server = Server({
  games: GAMES,
  origins: [Origins.LOCALHOST_IN_DEVELOPMENT, ...extraOrigins],
});

// Serve the built client from the same service (one free deploy).
server.app.use(serve(path.resolve('dist')));

void server.run(PORT, () => console.log(`Board game server on :${PORT}`));
