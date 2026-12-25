import { useState } from 'react';
import { loadPlayerName, savePlayerName } from '@/lib';
import { CATALOG } from '@/games';
import { ErrorBoundary } from './ErrorBoundary';
import { Home, NamePrompt, PlayerNameContext, Room } from './lobby';

const readUrl = () => {
  const q = new URLSearchParams(window.location.search);
  return { gameId: q.get('game'), matchID: q.get('match') };
};

export const App = () => {
  const [route, setRoute] = useState(readUrl);
  const [name, setName] = useState(loadPlayerName);
  const [renaming, setRenaming] = useState(false);

  const entry = CATALOG.find((c) => c.id === route.gameId);

  const openRoom = (gameId: string, matchID: string) => {
    window.history.pushState(null, '', `?game=${gameId}&match=${matchID}`);
    setRoute({ gameId, matchID });
  };

  const goHome = () => {
    window.history.pushState(null, '', window.location.pathname);
    setRoute(readUrl());
  };

  const pickName = (next: string) => {
    savePlayerName(next);
    setName(next);
    setRenaming(false);
  };

  if (name === null || renaming) {
    return <ErrorBoundary><NamePrompt initial={name ?? ''} onSave={pickName} /></ErrorBoundary>;
  }

  return (
    <ErrorBoundary>
      <PlayerNameContext.Provider value={name}>
        {entry && route.matchID
          ? <Room key={route.matchID} entry={entry} matchID={route.matchID} onExit={goHome} />
          : <Home onCreated={openRoom} onRename={() => setRenaming(true)} />}
      </PlayerNameContext.Provider>
    </ErrorBoundary>
  );
};
