import { useEffect, useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { SocketIO } from 'boardgame.io/multiplayer';
import { Client } from 'boardgame.io/react';
import type { CatalogEntry } from '@/games';
import { failed, IDLE, PENDING, type RequestState } from '../api/requestState';
import { loadSeat, saveSeat, type Seat } from '../api/seat';
import { t } from '../../messages';
import { SERVER_URL } from '../api/serverUrl';
import { AvatarPicker, Button, ExitContext, firstFreeAvatar, InviteContext, takenAvatars, withEmotes, type AvatarId } from '@/ui';
import { CopyLink } from './CopyLink';
import { WaitingRoom } from './WaitingRoom';
import '../lobby.css';

const lobby = new LobbyClient({ server: SERVER_URL });

const emoteLabels = () => ({ openLabel: t('emote'), senderLabel: (sender: string) => t('emoteFrom', { n: Number(sender) + 1 }) });

interface RoomProps {
  readonly entry: CatalogEntry;
  readonly matchID: string;
  readonly onExit: () => void;
}

export const Room = ({ entry, matchID, onExit }: RoomProps) => {
  // Lazy init: one client component per mounted room (Room is keyed by match in App).
  const [GameClient] = useState(() =>
    Client({ game: entry.game, board: withEmotes(entry.board, emoteLabels), multiplayer: SocketIO({ server: SERVER_URL }), debug: false }),
  );
  const [seat, setSeat] = useState<Seat | null>(() => loadSeat(matchID));
  const [name, setName] = useState('');
  const [request, setRequest] = useState<RequestState>(IDLE);
  const [taken, setTaken] = useState<ReadonlySet<AvatarId>>(new Set());
  const [avatar, setAvatar] = useState<AvatarId | null>(null);

  // A pawn someone else took meanwhile is no longer mine.
  const chosen = avatar !== null && !taken.has(avatar) ? avatar : firstFreeAvatar(taken);

  // Which pawns the others already took; refreshed while the join form is open.
  useEffect(() => {
    if (seat) return undefined;
    let stopped = false;
    const refresh = () => lobby.getMatch(entry.id, matchID).then(
      ({ players }) => { if (!stopped) setTaken(takenAvatars(players)); },
      () => undefined,
    );
    void refresh();
    const timer = window.setInterval(() => void refresh(), 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [seat, entry.id, matchID]);

  const join = async () => {
    if (request.status === 'pending') return;
    setRequest(PENDING);
    try {
      const res = await lobby.joinMatch(entry.id, matchID, { playerName: name.trim() || t('defaultPlayerName'), data: { avatar: chosen } });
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
        <InviteContext.Provider value={{
          code: matchID, url: window.location.href, roomLabel: t('roomCode'),
          copyLabel: t('copyInvite'), copiedLabel: t('copied'), failedLabel: t('copyFailed'), menuLabel: t('menu'),
        }}>
          <WaitingRoom lobby={lobby} gameId={entry.id} title={entry.title} matchID={matchID} me={seat.playerID}
            credentials={seat.credentials} onExit={onExit}>
            <GameClient matchID={matchID} playerID={seat.playerID} credentials={seat.credentials} />
          </WaitingRoom>
        </InviteContext.Provider>
      </ExitContext.Provider>
    );
  }

  return (
    <main className="lobby-root">
      <h1 className="lobby-title">{entry.title}</h1>
      <section className="lobby-panel">
        <div><Button size="sm" onClick={onExit}>{t('back')}</Button></div>
        <CopyLink url={window.location.href} code={matchID} />
        <label className="lobby-field">{t('yourName')}
          <input className="lobby-input" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <AvatarPicker value={chosen} taken={taken} label={t('avatar')} takenLabel={t('avatarTaken')}
          nameOf={(id) => t(`avatar.${id}`)} onChange={setAvatar} />
        <Button variant="primary" size="lg" disabled={request.status === 'pending'} onClick={() => void join()}>
          {request.status === 'pending' ? t('joining') : t('join')}
        </Button>
        {request.status === 'error' && <p role="alert" className="lobby-error">{request.message}</p>}
      </section>
    </main>
  );
};
