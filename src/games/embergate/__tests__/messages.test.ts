import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { AMBS, GUILD_IDS, LEADER_IDS, LEADERS, LORE_IDS, VOX_IDS, ABILITIES } from '../constants';
import { SYSTEMS } from '../rules/mapData';

const placeholders = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
const has = (key: string) => key in en;

describe('embergate messages', () => {
  it('vi has the same placeholders as en for every key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(vi[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('every id the UI looks up by name has a message', () => {
    const missing = [
      ...SYSTEMS.map((s) => `sys.${s.id}`),
      ...[...GUILD_IDS, ...VOX_IDS].flatMap((id) => [`card.${id}`, `cardText.${id}`]),
      ...LEADER_IDS.flatMap((id) => [`leader.${id}`, ...LEADERS[id].map((tr) => `trait.${tr}`)]),
      ...LORE_IDS.flatMap((id) => [`lore.${id}`, `loreText.${id}`]),
      ...Object.keys(ABILITIES).map((id) => `ability.${id}`),
      ...AMBS.flatMap((a) => [`amb.${a}`, `amb.${a}.hint`]),
    ].filter((k) => !has(k));
    expect(missing).toEqual([]);
  });
});
