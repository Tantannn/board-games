import { describe, expect, it } from 'vitest';
import { GAMES } from '../serverGames';

// Night Market's other moves are open offers and public actions.
const PUBLIC_EXCEPT: Readonly<Record<string, readonly string[]>> = { 'night-market': ['keepPlots'] };

const isRedacted = (move: unknown) => typeof move === 'object' && move !== null && 'redact' in move && move.redact === true;

// boardgame.io sends every client a log of move arguments; `redact` keeps hidden choices out of it.
describe('moves with secret arguments are redacted from the shared move log', () => {
  it.each(GAMES.map((g) => [g.name ?? '', g.moves ?? {}] as const))('%s', (name, moves) => {
    const secret = PUBLIC_EXCEPT[name] ?? Object.keys(moves);
    expect(secret.length).toBeGreaterThan(0);
    const moveMap = new Map<string, unknown>(Object.entries(moves));
    expect(secret.filter((m) => !isRedacted(moveMap.get(m)))).toEqual([]);
  });
});
