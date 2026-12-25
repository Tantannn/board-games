import { describe, expect, it } from 'vitest';
import { hideInitialState } from '../hideInitialState';

const secret = { G: { deck: ['king'] }, plugins: { random: { data: { seed: 'x' } } }, _stateID: 0 };
const stored = () => ({ initialState: secret, state: { G: { deck: ['king'] } } });
const blank = { G: {}, plugins: {}, _stateID: 0 };

describe('hideInitialState', () => {
  it('blanks the initial state and leaves the live state for playerView to filter', () => {
    const db = { fetch: stored };
    hideInitialState(db);
    expect(db.fetch()).toEqual({ initialState: blank, state: { G: { deck: ['king'] } } });
    expect(secret.G.deck).toEqual(['king']); // the stored copy is untouched
  });

  it('works with an async storage adapter and with fetches that skip the initial state', async () => {
    const db = { fetch: () => Promise.resolve(stored()) };
    hideInitialState(db);
    await expect(db.fetch()).resolves.toMatchObject({ initialState: blank });
    const plain = { fetch: () => ({}) };
    hideInitialState(plain);
    expect(plain.fetch()).toEqual({});
  });
});
