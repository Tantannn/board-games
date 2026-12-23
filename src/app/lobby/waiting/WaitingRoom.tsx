import type { ReactNode } from 'react';
import type { LobbyClient } from 'boardgame.io/client';
import { displayNames } from '@/lib';
import { t } from '../../messages';
import { CopyLink } from '../CopyLink';
import { isFull, useSeats } from './useSeats';
import { Button } from '@/ui';

interface WaitingRoomProps {
  readonly lobby: LobbyClient;
  readonly gameId: string;
  readonly title: string;
  readonly matchID: string;
  readonly me: string;
  readonly onExit: () => void;
  /** The game, mounted once every seat is taken. */
  readonly children: ReactNode;
}

export const WaitingRoom = ({ lobby, gameId, title, matchID, me, onExit, children }: WaitingRoomProps) => {
  const state = useSeats(lobby, gameId, matchID);

  if (state.status === 'ready' && isFull(state.seats)) return children;

  const seats = state.status === 'ready' ? state.seats : [];
  const names = displayNames(seats.map((s) => String(s.id)), seats);

  return (
    <main className="lobby-root">
      <h1 className="lobby-title">{title}</h1>
      <section className="lobby-panel">
        <div><Button size="sm" onClick={onExit}>{t('back')}</Button></div>
        {state.status === 'loading' && <p className="lobby-muted">{t('loadingRoom')}</p>}
        {state.status === 'error' && <p role="alert" className="lobby-error">{t('roomMissing')}</p>}
        {state.status === 'ready' && (
          <>
            <p role="status">{t('waitingFor', { n: seats.filter((s) => s.name).length, total: seats.length })}</p>
            <ul className="lobby-seats">
              {seats.map((s) => (
                <li key={s.id} className={s.name ? 'lobby-seat' : 'lobby-seat lobby-muted'}>
                  {s.name ? names[String(s.id)] : t('emptySeat')}
                  {String(s.id) === me ? ` ${t('you')}` : ''}
                </li>
              ))}
            </ul>
            <CopyLink url={window.location.href} />
          </>
        )}
      </section>
    </main>
  );
};
