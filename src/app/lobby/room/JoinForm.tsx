import { useEffect, useState } from 'react';
import type { LobbyClient } from 'boardgame.io/client';
import type { CatalogEntry } from '@/games';
import { Avatar, AvatarPicker, Button, firstFreeAvatar, takenAvatars, type AvatarId } from '@/ui';
import { failed, IDLE, PENDING, type RequestState } from '../api/requestState';
import { saveSeat, type Seat } from '../api/seat';
import { t } from '../../messages';
import { CopyLink } from './CopyLink';
import { RoomShell } from './RoomShell';
import { SeatPips } from './SeatPips';
import type { SeatInfo } from './useSeats';

const POLL_MS = 2000;

interface JoinFormProps {
  readonly lobby: LobbyClient;
  readonly entry: CatalogEntry;
  readonly matchID: string;
  readonly onJoined: (seat: Seat) => void;
  readonly onExit: () => void;
}

/** Before taking a seat: share the room, pick a name and a pawn, see who is already there. */
export const JoinForm = ({ lobby, entry, matchID, onJoined, onExit }: JoinFormProps) => {
  const [name, setName] = useState('');
  const [request, setRequest] = useState<RequestState>(IDLE);
  const [players, setPlayers] = useState<readonly SeatInfo[]>([]);
  const [avatar, setAvatar] = useState<AvatarId | null>(null);
  const [missing, setMissing] = useState(false);

  const taken = takenAvatars(players);
  // A pawn someone else took meanwhile is no longer mine.
  const chosen = avatar !== null && !taken.has(avatar) ? avatar : firstFreeAvatar(taken);
  const seated = players.filter((p) => p.name).length;
  const shownName = name.trim();

  // Which pawns and seats the others already took; refreshed while the form is open.
  useEffect(() => {
    let stopped = false;
    const refresh = () => lobby.getMatch(entry.id, matchID).then(
      (match) => { if (!stopped) { setPlayers(match.players); setMissing(false); } },
      (e: unknown) => { if (!stopped && e instanceof Error && e.message.includes('404')) setMissing(true); },
    );
    void refresh();
    const timer = window.setInterval(() => void refresh(), POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [lobby, entry.id, matchID]);

  const join = async () => {
    if (request.status === 'pending' || missing || !shownName) return;
    setRequest(PENDING);
    try {
      const res = await lobby.joinMatch(entry.id, matchID, { playerName: shownName, data: { avatar: chosen } });
      const seat = { playerID: res.playerID, credentials: res.playerCredentials };
      saveSeat(matchID, seat);
      onJoined(seat);
    } catch (e) {
      setRequest(failed(e, t('joinFailed')));
    }
  };

  return (
    <RoomShell entry={entry} onExit={onExit}>
      <main className="rm-grid">
        <section className="rm-panel" aria-label={t('roomCodeLabel')}>
          <CopyLink url={window.location.href} code={matchID} />
          <div className="rm-preview">
            <div className="rm-preview-head">
              <span className="rm-eyebrow">{t('tablePreview')}</span>
              <span className="rm-badge"><span className="rm-dot" />{t('readyToJoin')}</span>
            </div>
            <div className="rm-stage">
              <span className="rm-pedestal"><Avatar id={chosen} /></span>
              <div className="rm-who">
                <span className={shownName ? 'rm-who-name' : 'rm-who-name rm-who-empty'}>{shownName || t('defaultPlayerName')}</span>
                <span className="rm-who-pawn">{t(`avatar.${chosen}`)}</span>
              </div>
            </div>
            <div className="rm-seatbar">
              <span>{t('roomSeats', { taken: seated, total: players.length })}</span>
              <SeatPips filled={seated} total={players.length} />
            </div>
          </div>
        </section>
        <section className="rm-panel" aria-label={t('yourName')}>
          <div className="rm-field">
            <label htmlFor="rm-name" className="rm-label">{t('yourName')}</label>
            <input id="rm-name" className="rm-name" value={name} maxLength={20} autoComplete="nickname"
              required autoFocus aria-describedby={shownName ? undefined : 'rm-name-hint'}
              placeholder={t('namePlaceholder')} onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void join(); }} />
            {!shownName && <p id="rm-name-hint" className="lobby-muted">{t('nameRequired')}</p>}
          </div>
          <div className="rm-field">
            <span className="rm-label">{t('choosePawn')}</span>
            <AvatarPicker value={chosen} taken={taken} label={t('avatar')} takenLabel={t('avatarTaken')}
              nameOf={(id) => t(`avatar.${id}`)} onChange={setAvatar} />
          </div>
          <Button variant="primary" size="lg" disabled={request.status === 'pending' || missing || !shownName} onClick={() => void join()}>
            {request.status === 'pending' ? t('joining') : `${t('join')} →`}
          </Button>
          {missing && <p role="alert" className="lobby-error">{t('roomMissing')}</p>}
          {request.status === 'error' && <p role="alert" className="lobby-error">{request.message}</p>}
        </section>
      </main>
    </RoomShell>
  );
};
