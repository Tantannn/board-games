import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { SocketIO } from 'boardgame.io/multiplayer';
import { Client } from 'boardgame.io/react';
import type { CatalogEntry } from '@/games';
import { loadSeat, saveSeat, type Seat } from './seat';
import { SERVER_URL } from './serverUrl';

const lobby = new LobbyClient({ server: SERVER_URL });

export const Room = ({ entry, matchID }: { entry: CatalogEntry; matchID: string }) => {
  // Lazy init: one client component per mounted room (Room is keyed by match in App).
  const [GameClient] = useState(() =>
    Client({ game: entry.game, board: entry.board, multiplayer: SocketIO({ server: SERVER_URL }), debug: false }),
  );
  const [seat, setSeat] = useState<Seat | null>(() => loadSeat(matchID));
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const join = async () => {
    setError(null);
    try {
      const res = await lobby.joinMatch(entry.id, matchID, { playerName: name.trim() || 'Player' });
      const s = { playerID: res.playerID, credentials: res.playerCredentials };
      saveSeat(matchID, s);
      setSeat(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Room full or not found');
    }
  };

  if (seat) return <GameClient matchID={matchID} playerID={seat.playerID} credentials={seat.credentials} />;

  return (
    <main className="app-root">
      <h1>{entry.title}</h1>
      <section className="app-panel">
        <p>Share this link with friends: <code>{window.location.href}</code></p>
        <label>Your name <input value={name} onChange={(e) => setName(e.target.value)} /></label>{' '}
        <button type="button" className="app-primary" onClick={() => void join()}>Join</button>
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
};
