# 0001: boardgame.io on one free Node service

Status: accepted · Date: 2026-12-21 · Revisit by: 2027-06-21

## Context
Private multiplayer board games for up to 8 friends, $0 hosting, many games over time.
Games are turn/phase based with negotiation; real-time physics is not needed.

## Decision
- **Engine:** boardgame.io. Game = pure `setup` + `moves` + `endIf`; server is authoritative,
  syncs state over socket.io, has a lobby API. Each new game is a folder + registry entry.
- **Hosting:** one Render free web service runs the game server AND serves the built client
  (`koa-static` on `dist/`). One URL, no CORS, no second deploy.

## Alternatives rejected
- **Cloudflare Durable Objects:** free and no cold start, but we would write sync, lobby and
  turn handling ourselves. More code to own for a hobby app.
- **Colyseus:** stronger for real-time rooms; more boilerplate for turn-based rules.
- **Client on Cloudflare Pages + server on Render:** faster static load, but two deploys + CORS.
  Possible later via `VITE_SERVER_URL` / `ALLOWED_ORIGINS` without code changes.

## Consequences
- Free tier sleeps after ~15 min idle: first visit waits ~30 s.
- Matches live in memory until a storage adapter is added (see roadmap): a restart ends games.
- boardgame.io is in low-maintenance mode (0.50.x). If it stalls on a React/Node upgrade,
  the game logic (pure functions) ports to another engine; only the wiring changes.
