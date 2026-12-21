import { useState } from 'react';
import { CATALOG } from '@/games';
import { ErrorBoundary } from './ErrorBoundary';
import { Home } from './Home';
import { Room } from './Room';

const readUrl = () => {
  const q = new URLSearchParams(window.location.search);
  return { gameId: q.get('game'), matchID: q.get('match') };
};

export const App = () => {
  const [route, setRoute] = useState(readUrl);

  const entry = CATALOG.find((c) => c.id === route.gameId);

  const openRoom = (gameId: string, matchID: string) => {
    window.history.pushState(null, '', `?game=${gameId}&match=${matchID}`);
    setRoute({ gameId, matchID });
  };

  return (
    <ErrorBoundary>
      {entry && route.matchID
        ? <Room key={route.matchID} entry={entry} matchID={route.matchID} />
        : <Home onCreated={openRoom} />}
    </ErrorBoundary>
  );
};
