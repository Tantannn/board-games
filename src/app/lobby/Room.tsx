import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { SocketIO } from 'boardgame.io/multiplayer';
import { Client } from 'boardgame.io/react';
import type { CatalogEntry } from '@/games';
import { failed, IDLE, PENDING, type RequestState } from './requestState';
import { loadSeat, saveSeat, type Seat } from './seat';
import { t } from '../messages';
import { SERVER_URL } from './serverUrl';
import { Button, ExitContext } from '@/ui';
import { CopyLink } from './CopyLink';
import { WaitingRoom } from './waiting/WaitingRoom';
import './lobby.css';

const lobby = new LobbyClient({ server: SERVER_URL });

interface RoomProps {
  readonly entry: CatalogEntry;
  readonly matchID: string;
  readonly onExit: () => void;
}

export const Room = ({ entry, matchID, onExit }: RoomProps) => {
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

  if (seat) {
    return (
      <ExitContext.Provider value={{
        triggerLabel: t('quit'), title: t('quitTitle'), message: t('quitMessage'),
        confirmLabel: t('quitConfirm'), cancelLabel: t('quitCancel'), onConfirm: onExit,
      }}>
        <WaitingRoom lobby={lobby} gameId={entry.id} title={entry.title} matchID={matchID} me={seat.playerID} onExit={onExit}>
          <GameClient matchID={matchID} playerID={seat.playerID} credentials={seat.credentials} />
        </WaitingRoom>
      </ExitContext.Provider>
    );
  }

  return (
    <main className="lobby-root">
      <h1 className="lobby-title">{entry.title}</h1>
      <section className="lobby-panel">
        <div><Button size="sm" onClick={onExit}>{t('back')}</Button></div>
        <CopyLink url={window.location.href} />
        <label className="lobby-field">{t('yourName')}
          <input className="lobby-input" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <Button variant="primary" size="lg" disabled={request.status === 'pending'} onClick={() => void join()}>
          {request.status === 'pending' ? t('joining') : t('join')}
        </Button>
        {request.status === 'error' && <p role="alert" className="lobby-error">{request.message}</p>}
      </section>
    </main>
  );
};
