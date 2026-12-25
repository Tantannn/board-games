interface FetchResult { initialState?: { G: unknown; plugins: unknown } }
interface MatchStorage { fetch: (matchID: string, opts: never) => FetchResult | Promise<FetchResult> }

const scrub = (result: FetchResult): FetchResult =>
  result.initialState ? { ...result, initialState: { ...result.initialState, G: {}, plugins: {} } } : result;

/**
 * boardgame.io sends a match's initial state to every client without playerView: all hands, the deck and the seed.
 * Clients only need it for reset(), which this app never calls, so the stored copy is blanked on the way out.
 */
export const hideInitialState = (db: MatchStorage): void => {
  const fetch = db.fetch.bind(db);
  db.fetch = (matchID, opts) => {
    const result = fetch(matchID, opts);
    return result instanceof Promise ? result.then(scrub) : scrub(result);
  };
};
