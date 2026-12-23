import { useEffect, useState } from 'react';
import type { LobbyClient } from 'boardgame.io/client';
import { t } from '../../messages';
import { openRooms, type OpenRoom } from './roomsLogic';
import { Button } from '@/ui';

const POLL_MS = 3000;

interface OpenRoomsProps {
  readonly lobby: LobbyClient;
  readonly gameId: string;
  readonly onJoin: (matchID: string) => void;
}

/** Waiting rooms of the chosen game, so friends can join without a code. */
export const OpenRooms = ({ lobby, gameId, onJoin }: OpenRoomsProps) => {
  const [rooms, setRooms] = useState<readonly OpenRoom[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    let stopped = false;
    setRooms(null);
    const poll = async () => {
      try {
        const { matches } = await lobby.listMatches(gameId, { isGameover: false });
        if (stopped) return;
        setRooms(openRooms(matches));
        setFailed(false);
      } catch {
        if (!stopped) setFailed(true);
      }
      if (!stopped) timer = window.setTimeout(() => void poll(), POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [lobby, gameId]);

  return (
    <section className="lobby-rooms" aria-label={t('openRooms')}>
      <h2 className="lobby-sub">{t('openRooms')}</h2>
      {failed && rooms === null && <p className="lobby-muted">{t('roomsFailed')}</p>}
      {rooms?.length === 0 && <p className="lobby-muted">{t('noOpenRooms')}</p>}
      <ul className="lobby-roomlist">
        {rooms?.map((r) => (
          <li key={r.matchID} className="lobby-room">
            <span className="lobby-room-code">{r.matchID}</span>
            <span className="lobby-room-who">{r.names.length > 0 ? r.names.join(', ') : t('roomEmptyHost')}</span>
            <span className="lobby-muted">{t('roomSeats', { taken: r.names.length, total: r.total })}</span>
            <Button size="sm" onClick={() => onJoin(r.matchID)}>{t('joinRoom')}</Button>
          </li>
        ))}
      </ul>
    </section>
  );
};
