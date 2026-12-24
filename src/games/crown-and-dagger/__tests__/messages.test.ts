import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { ACTION_IDS, ROLES } from '../constants';

const placeholders = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe('crown and dagger messages', () => {
  it('vi has the same placeholders as en for every key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect(placeholders(vi[key]), key).toEqual(placeholders(en[key]));
  });

  it('every role and action has its names', () => {
    const missing = [
      ...ROLES.flatMap((r) => [`role.${r}`, `role.${r}.sub`, `role.${r}.action`, `role.${r}.block`]),
      ...ACTION_IDS.flatMap((a) => [`act.${a}`, `act.${a}.desc`]),
    ].filter((k) => !(k in en));
    expect(missing).toEqual([]);
  });
});
