import { useEffect, useState } from 'react';
import type { LobbyClient } from 'boardgame.io/client';
import { CATALOG } from '@/games';
import { t } from '../../messages';
import { openRooms, type OpenRoom } from './roomsLogic';
import { Button } from '@/ui';
import { GameIcon } from './GameIcon';
import { themeOf } from './gameTheme';

const POLL_MS = 3000;

interface OpenRoomsProps {
  readonly lobby: LobbyClient;
  readonly onJoin: (gameId: string, matchID: string) => void;
}

const titleOf = (gameId: string): string => CATALOG.find((c) => c.id === gameId)?.title ?? gameId;

/** Waiting rooms of every game, so friends can join without a code. */
export const OpenRooms = ({ lobby, onJoin }: OpenRoomsProps) => {
  const [rooms, setRooms] = useState<readonly OpenRoom[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    let stopped = false;
    const poll = async () => {
      try {
        const lists = await Promise.all(CATALOG.map((c) => lobby.listMatches(c.id, { isGameover: false })));
        if (stopped) return;
        setRooms(openRooms(lists.flatMap((l) => l.matches), Date.now()));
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
  }, [lobby]);

  return (
    <section className="lobby-rooms" aria-label={t('openRooms')}>
      <h2 className="lobby-sub">{t('openRooms')}</h2>
      {failed && rooms === null && <p className="lobby-muted">{t('roomsFailed')}</p>}
      {rooms?.length === 0 && <p className="lobby-muted">{t('noOpenRooms')}</p>}
      <ul className="lobby-roomlist">
        {rooms?.map((r) => (
          <li key={r.matchID} className="lobby-room lb-room" style={{ '--card-accent': themeOf(r.gameId).accent }}>
            <span className="lb-room-icon" aria-hidden="true"><GameIcon id={r.gameId} /></span>
            <div className="lb-room-info">
              <strong className="lb-room-title">{titleOf(r.gameId)}</strong>
              <span className="lobby-muted lb-room-who">{r.names.length > 0 ? r.names.join(', ') : t('roomEmptyHost')}</span>
              <span className="lb-room-meta">
                <span className="lobby-room-code">{r.matchID}</span>
                <span className="lb-seats lb-room-pips" aria-hidden="true">
                  {Array.from({ length: r.total }, (_, i) => <span key={i} className={i < r.names.length ? 'lb-seat lb-seat-on' : 'lb-seat'} />)}
                </span>
                <span className="lobby-muted">{t('roomSeats', { taken: r.names.length, total: r.total })}</span>
              </span>
            </div>
            <Button size="sm" variant="primary" onClick={() => onJoin(r.gameId, r.matchID)}>{t('joinRoom')}</Button>
          </li>
        ))}
      </ul>
    </section>
  );
};
