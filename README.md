# Board Games

Private multiplayer board games for friends (boardgame.io + React + TS).

## Run locally
    npm install
    npm run dev:server   # terminal 1, :8000
    npm run dev:client   # terminal 2, open http://localhost:5173

## Deploy free (Render)
1. Render → New → Blueprint → pick this repo (uses `render.yaml`).
2. Open the Render URL, create a room, share the link.
Env vars: none needed when the server serves the client (see `.env.example`).
Free tier sleeps after ~15 min idle (first load ~30 s) and keeps matches in memory only.

## Add a game
See `CLAUDE.md` (structure, checklist) and `docs/adr/`.
1. `src/games/<id>/` with `game.ts` (boardgame.io Game) + `Board.tsx`.
2. Register logic in `src/games/serverGames.ts`, logic + board in `src/games/catalog.ts`.

## Night Market rules (original)
5 nights on a 12x8 market. Each night: stalls + 3 vendor tiles dealt, players trade
(structured offers: stalls/vendors/coins), then place vendors on own stalls.
Income per connected same-owner same-vendor group: full sets pay 1500/stall, leftovers 400/stall.
Set sizes 3-6 by vendor type. Most coins after night 5 wins. Numbers in `constants.ts`.
