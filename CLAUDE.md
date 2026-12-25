# Board Games: project guide

Private web app to play custom board games online with friends (2–10 players), hosted for $0.
Not published or sold. Many games over time; each game is a self-contained module.

## Direction
1. **Now:** Night Market (original trading + stall-placement game) playable end to end. Playtest, tune `constants.ts`.
2. **Deploy:** Render free tier via `render.yaml` (one service serves API + client). See ADR 0001.
3. **Accounts + saves:** Google sign-in and persisted matches (Supabase Auth + Postgres storage
   adapter for boardgame.io). Then move seat credentials out of `localStorage` (see Overrides).
4. **Second game:** proves the registry. Extract shared pieces only when two games need them.
5. **Later:** match history per user, rematch, spectators, mobile layout.

Out of scope: public matchmaking, payments, publishing or selling any game. Private
friends-only, published games and reskins of published games are allowed; keep names, text and art our own, and never ship them publicly.

## Stack
React 18 + TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`),
Vite, React Compiler, boardgame.io 0.50 (server: Koa + socket.io), Vitest. Node ≥ 22.

## Structure
```
server/index.ts            game server + serves dist/
src/app/                   shell: App (URL routing), ErrorBoundary
  lobby/                   Home (create room), Room (join + mount game client)
src/games/                 one folder per game, flat catalog of peers
  index.ts                 client barrel: CATALOG (logic + board)
  serverGames.ts           server entry: GAMES (logic only, no React)
  night-market/
    index.ts               server-safe barrel (game logic)
    client.ts              client barrel (Board)
    game.ts constants.ts (MARKET_MAP, schedules, payouts) types.ts view.ts (hides secrets) messages.ts Board.tsx
    flow/                  night phases: claim → trade → build → earnings (3–5 players, 6 nights)
    claim/                 plot-deed picking UI
    market/                map parser + StallGrid view
    cards/                 food cards + stall tags (shared by trading and status)
    trading/               offer logic + offer builder UI
    scoring/               income + ranking logic
    status/                status bar, rules, players, supply, tonight, log
    alerts/                toasts + chime: offers, deals, phase changes
    session/               quit + who is online (presence)
    (tests in __tests__/ next to the code they cover)
  starhold/                role-draft + station-building game (Citadels-style, sci-fi). game.ts, constants.ts (SECTORS),
                           flow/ (rounds, role calls), moves/, draft/, sectors/, scoring/, table/{cards,log,play,players,status} (UI), view.ts (hides secrets)
  cloudport/             airship bidding, shares and placement game (3–5). constants.ts, flow/ (step script, settle),
                           moves/, rules/ (pure logic), table/{board,play,players,status} (UI), view.ts (hides secrets)
  reliquary/             auction and card-value game (3–5). cards.ts (deck), flow/, moves/, rules/, table/, view.ts
  seven-megastructures/  simultaneous card-draft game (3–7). data/ (cards.ts generated from the CSV, boards.ts: 7 megastructures, sides A/B), setup/ (room options), assets/ (78 card crops + 7 megastructure banners),
                           rules/ (quoteLogic = neighbor trade plans, scoreLogic), flow/ (turns, passing, conflict), moves/, table/{cards,play,players,sector,status} (UI), view.ts (hides hands)
  bloom-and-thorn/       bluff-and-bid disc game (3–6; Skull-style rules, own names/art). constants.ts, flow/ (round end, penalties), moves/, rules/ruleLogic.ts, table/{discs,play,players,status} (UI), view.ts (hides face-down discs and hands)
  false-light/           one-night hidden-role game (3–10; One Night Werewolf-style rules, own names). constants.ts (roles, wake order, random step lengths),
                           setup/ (deck + room options), flow/ (stages), moves/, rules/ (nightLogic = powers, outcomeLogic = votes + winners),
                           table/{cards,play,players,status} (UI), view.ts (allow-list: own card and notes only)
src/ui/                    design system: tokens (ui.css); controls/ (Button, IconButton, NumberStepper, Select, Pressable, SeatTag, LocaleToggle), dialogs/ (ConfirmDialog, ExitButton, InviteButton)
                           table/ (TableShell, LogList): shared game-table layout
                           hints/ (NextStep line + HintToggle): "Next step" text per game; controls tagged `data-hint` glow
src/lib/                   generic, domain-free: i18n/ (createT, locale, displayNames), audio/ (chime, sfx), log, assertNever, seatStatus
docs/adr/                  decisions
```
Layers: `app → games → ui / lib`. Raw `<button>` is banned outside `src/ui/` (lint): use a primitive. A game never imports `app`. Games never import each other.

## Add a game
1. `src/games/<kebab-id>/` with `game.ts`, `constants.ts`, `types.ts`, `Board.tsx`, `index.ts`, `client.ts`.
2. Move args are `unknown` and validated with guards (ADR 0002). Client gets a typed `XxxMoves` interface.
3. Register in `src/games/serverGames.ts` and `src/games/catalog.ts`.
4. Next step hint: `table/hintLogic.ts` exports `hintFor(G, me)` (one case per stage, button names via `t`, never typed twice);
   pass it to `TableShell` and tag the controls it names with `data-hint`. A new stage or move needs its case.
5. Tests in `__tests__/`: pure logic unit tests + a flow test with boardgame.io `Local` clients.

## Commands
`npm run dev:server` + `npm run dev:client` (http://localhost:5173) · `npm run check` (tsc + tests) ·
`npm run build` · `npm start` (prod, reads `.env`) · `npm run check:browser [-- --timer]` (headless Chrome
scenarios on :8123) · `archlint` (personal lint gate, local only).

## Conventions: project overrides
- **i18n:** no strings in components. Each module owns `messages/` (`index.ts` builds `t` with `createT(en, { vi })`; `en.ts`, `vi.ts` must have the same keys);
  game state stores events (`LogEvent`), never display text. Locales: `en`, `vi` (picker in the lobby, page reloads on switch); add a locale = same keys.
- **Seat credentials in `localStorage`:** boardgame.io per-match seat secrets, not login tokens.
  Revisit at step 3 (accounts): move to HttpOnly cookie / server session.
- **No router / query cache yet:** two screens, URL params `?game=&match=` read in `App`.
  Add TanStack Router + Query when a screen loads server data (profile, history).
- **Classes:** only where a framework requires one (`ErrorBoundary`). Game state = plain data + pure functions.
- **Two barrels per game** (`index.ts` server-safe, `client.ts` UI) so the server never loads React/CSS.
- Env: see `.env.example`; all values optional on single-service deploy. Never put secrets in `VITE_*`.
