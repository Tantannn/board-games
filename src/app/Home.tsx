import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { CATALOG } from '@/games';
import { SERVER_URL } from './serverUrl';

const lobby = new LobbyClient({ server: SERVER_URL });

export const Home = ({ onCreated }: { onCreated: (gameId: string, matchID: string) => void }) => {
  const [gameId, setGameId] = useState(CATALOG[0]?.id ?? '');
  const [numPlayers, setNumPlayers] = useState(4);
  const [error, setError] = useState<string | null>(null);

  const entry = CATALOG.find((c) => c.id === gameId);

  const create = async () => {
    setError(null);
    try {
      const { matchID } = await lobby.createMatch(gameId, { numPlayers });
      onCreated(gameId, matchID);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create match');
    }
  };

  return (
    <main className="app-root">
      <h1>Board Games</h1>
      <section className="app-panel">
        <label>Game{' '}
          <select value={gameId} onChange={(e) => setGameId(e.target.value)}>
            {CATALOG.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>{' '}
        <label>Players{' '}
          <input type="number" min={entry?.minPlayers} max={entry?.maxPlayers} value={numPlayers}
            onChange={(e) => setNumPlayers(Number(e.target.value))} />
        </label>{' '}
        <button type="button" className="app-primary" onClick={() => void create()}>Create room</button>
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
};
