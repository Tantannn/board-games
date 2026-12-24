import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GUILD_IDS, LEADERS, LORE_IDS, RES, SUITS, VOX_IDS } from '../constants';

const file = (path: string): string => new URL(`../assets/${path}.webp`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

describe('image assets', () => {
  it.each([
    ['lore', LORE_IDS],
    ['leaders', Object.keys(LEADERS)],
    ['suits', SUITS],
    ['res', RES],
    ['court', [...GUILD_IDS, ...VOX_IDS]],
  ] as const)('every %s id has an image', (folder, ids) => {
    const missing = ids.filter((id) => !existsSync(file(`${folder}/${id}`)));
    expect(missing).toEqual([]);
  });

  it('has the piece icons and map', () => {
    for (const p of ['pieces/ship', 'pieces/shipHurt', 'pieces/city', 'pieces/cityHurt', 'pieces/port', 'pieces/portHurt', 'map']) {
      expect(existsSync(file(p)), p).toBe(true);
    }
  });
});
