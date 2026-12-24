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
6 nights on a market of 6 blocks (95 stalls) split by alleys. Each night: stalls + 3 vendor tiles dealt, players trade
(structured offers: stalls/vendors/coins), then place vendors on own stalls.
Income per connected same-owner same-vendor group (inside one block): full sets pay 1500/stall, leftovers 400/stall.
Set sizes 3-6 by vendor type. Most coins after night 6 wins. Numbers and the market map (`MARKET_MAP`) in `constants.ts`.

## Crown & Dagger rules (original, 2-6 players)
Bluffing game: 2 cards each, 15-card Court Deck (5 roles x3), 50 Gold Crowns. One action per turn; role actions may be
bluffs and can be challenged, then blocked, then the block challenged. Usurp (7) is mandatory at 10+ gold. 2 players start with 1 gold.
Role art is optional: see `docs/crown-and-dagger-image-prompts.md` (`assets/roles/<role>.webp`, `assets/back.webp`).

## Image zoom convention
Every picture that does not already do something when clicked opens large in a dialog (`ZoomImage` in `src/ui`).
Pictures that are themselves a control (a hand card you select, a map system you pick) do not zoom; hover or the
rules panel explains them instead. Use `ZoomImage` for any new static image (portraits, icons, card art, chips).
Map pieces and icons are SVG: they pop out on hover (`.eg-pop` in `src/games/embergate/board.css`).
