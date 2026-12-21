import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { SocketIO } from 'boardgame.io/multiplayer';
import { Client } from 'boardgame.io/react';
import type { CatalogEntry } from '@/games';
import { failed, IDLE, PENDING, type RequestState } from './requestState';
import { loadSeat, saveSeat, type Seat } from './seat';
import { t } from '../messages';
import { SERVER_URL } from './serverUrl';
import { Button } from '@/ui';

const lobby = new LobbyClient({ server: SERVER_URL });

interface RoomProps {
  readonly entry: CatalogEntry;
  readonly matchID: string;
}

export const Room = ({ entry, matchID }: RoomProps) => {
  // Lazy init: one client component per mounted room (Room is keyed by match in App).
  const [GameClient] = useState(() =>
    Client({ game: entry.game, board: entry.board, multiplayer: SocketIO({ server: SERVER_URL }), debug: false }),
  );
  const [seat, setSeat] = useState<Seat | null>(() => loadSeat(matchID));
  const [name, setName] = useState('');
  const [request, setRequest] = useState<RequestState>(IDLE);

  const join = async () => {
    if (request.status === 'pending') return;
    setRequest(PENDING);
    try {
      const res = await lobby.joinMatch(entry.id, matchID, { playerName: name.trim() || t('defaultPlayerName') });
      const s = { playerID: res.playerID, credentials: res.playerCredentials };
      saveSeat(matchID, s);
      setSeat(s);
    } catch (e) {
      setRequest(failed(e, t('joinFailed')));
    }
  };

  if (seat) return <GameClient matchID={matchID} playerID={seat.playerID} credentials={seat.credentials} />;

  return (
    <main className="app-root">
      <h1>{entry.title}</h1>
      <section className="app-panel">
        <p>{t('shareLink')} <code>{window.location.href}</code></p>
        <label>{t('yourName')} <input value={name} onChange={(e) => setName(e.target.value)} /></label>{' '}
        <Button variant="primary" disabled={request.status === 'pending'} onClick={() => void join()}>
          {request.status === 'pending' ? t('joining') : t('join')}
        </Button>
        {request.status === 'error' && <p role="alert">{request.message}</p>}
      </section>
    </main>
  );
};
