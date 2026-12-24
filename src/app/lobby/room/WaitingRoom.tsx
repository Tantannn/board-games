import { useEffect, type ReactNode } from 'react';
import type { LobbyClient } from 'boardgame.io/client';
import type { CatalogEntry } from '@/games';
import { displayNames } from '@/lib';
import { Avatar, firstFreeAvatar, lostAvatarTie, seatAvatars, takenAvatars } from '@/ui';
import { t } from '../../messages';
import { HEARTBEAT_MS } from '../api/presence';
import { CopyLink } from './CopyLink';
import { RoomShell } from './RoomShell';
import { SeatPips } from './SeatPips';
import { isFull, useSeats } from './useSeats';

interface WaitingRoomProps {
  readonly lobby: LobbyClient;
  readonly entry: CatalogEntry;
  readonly matchID: string;
  readonly me: string;
  readonly credentials: string;
  readonly onExit: () => void;
  /** The game, mounted once every seat is taken. */
  readonly children: ReactNode;
}

export const WaitingRoom = ({ lobby, entry, matchID, me, credentials, onExit, children }: WaitingRoomProps) => {
  const gameId = entry.id;
  const state = useSeats(lobby, gameId, matchID);

  const players = state.status === 'ready' ? state.seats : null;
  const loaded = players !== null;

  // Two people can pick the same pawn at the same moment; the lower seat keeps it, the other switches.
  useEffect(() => {
    if (players === null || !lostAvatarTie(players, me)) return;
    const avatar = firstFreeAvatar(takenAvatars(players, me));
    lobby.updatePlayer(gameId, matchID, { playerID: me, credentials, data: { avatar } }).catch(() => undefined);
  }, [players, me, credentials, lobby, gameId, matchID]);

  const full = players !== null && isFull(players);
  const myData = players?.find((p) => String(p.id) === me)?.data;
  const myAvatar = typeof myData === 'object' && myData !== null && 'avatar' in myData ? myData.avatar : undefined;

  // Heartbeat: the home page lists a room only while someone is still waiting in it.
  useEffect(() => {
    if (!loaded || full) return undefined;
    const beat = () => {
      lobby.updatePlayer(gameId, matchID, { playerID: me, credentials, data: { avatar: myAvatar, seenAt: Date.now() } })
        .catch(() => undefined);
    };
    beat();
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    return () => window.clearInterval(timer);
  }, [loaded, full,myAvatar, me, credentials, lobby, gameId, matchID]);

  if (state.status === 'ready' && isFull(state.seats)) return children;

  const seats = state.status === 'ready' ? state.seats : [];
  const ids = seats.map((s) => String(s.id));
  const names = displayNames(ids, seats);
  const avatars = seatAvatars(ids, seats);
  const seated = seats.filter((s) => s.name).length;

  return (
    <RoomShell entry={entry} onExit={onExit}>
      <main className="rm-grid">
        <section className="rm-panel" aria-label={t('roomCodeLabel')}>
          <CopyLink url={window.location.href} code={matchID} />
        </section>
        <section className="rm-panel" aria-label={t('seatsTitle')}>
          {state.status === 'loading' && <p className="lobby-muted">{t('loadingRoom')}</p>}
          {state.status === 'error' && <p role="alert" className="lobby-error">{t('roomMissing')}</p>}
          {state.status === 'ready' && (
            <>
              <div className="rm-preview-head">
                <h2 className="rm-heading">{t('waitingTitle')}</h2>
                <span className="rm-badge"><span className="rm-dot" />{t('seatedIn', { code: matchID })}</span>
              </div>
              <p role="status" className="rm-sub">{t('waitingFor', { n: seated, total: seats.length })}</p>
              <ul className="rm-seats">
                {seats.map((s) => {
                  const id = String(s.id);
                  return (
                    <li key={s.id} className={s.name ? 'rm-seat' : 'rm-seat rm-seat-empty'}>
                      <span className="rm-seat-pawn">{s.name && avatars[id] ? <Avatar id={avatars[id] ?? 'propeller'} /> : null}</span>
                      <span className="rm-seat-name">
                        {s.name ? names[id] : t('emptySeat')}{id === me ? ` ${t('you')}` : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="rm-seatbar">
                <span>{t('roomSeats', { taken: seated, total: seats.length })}</span>
                <SeatPips filled={seated} total={seats.length} />
              </div>
            </>
          )}
        </section>
      </main>
    </RoomShell>
  );
};
