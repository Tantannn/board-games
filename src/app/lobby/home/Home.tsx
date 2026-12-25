import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { CATALOG } from '@/games';
import { Button, LocaleToggle } from '@/ui';
import { GameLibrary } from './GameLibrary';
import { JoinByCode } from './JoinByCode';
import { OpenRooms } from './OpenRooms';
import { RoomPanel } from './RoomPanel';
import { t } from '../../messages';
import { SERVER_URL } from '../api/serverUrl';
import { LobbyChat } from '../chat/LobbyChat';
import { usePlayerName } from '../name/playerNameContext';
import '../lobby.css';
import '../theme.css';
import './home.css';

const lobby = new LobbyClient({ server: SERVER_URL });

interface HomeProps {
  readonly onCreated: (gameId: string, matchID: string) => void;
  readonly onRename: () => void;
}

const DEFAULT_PLAYERS = 4;

export const Home = ({ onCreated, onRename }: HomeProps) => {
  const name = usePlayerName();

  const [gameId, setGameId] = useState(CATALOG[0]?.id ?? '');
  const [wantedPlayers, setWantedPlayers] = useState(DEFAULT_PLAYERS);
  const [notFound, setNotFound] = useState(false);

  const entry = CATALOG.find((c) => c.id === gameId);

  // A link names its game; a bare code is looked up in every game.
  const joinByCode = async (matchID: string, linkGame: string | null) => {
    setNotFound(false);
    const candidates = linkGame ? [linkGame] : CATALOG.map((c) => c.id);
    for (const id of candidates) {
      const match = await lobby.getMatch(id, matchID).catch(() => null);
      if (match?.gameName === id) return onCreated(id, matchID);
    }
    setNotFound(true);
  };

  return (
    <div className="lb-root">
      <header className="lb-header">
        <div className="lb-header-inner">
          <span className="lb-brand">
            <span className="lb-brand-emblem" aria-hidden="true">♛</span>
            <span className="lb-brand-title">{t('appTitle')}</span>
          </span>
          <div className="lb-header-tools">
            <Button size="sm" aria-label={t('nameChange', { name })} onClick={onRename}>{name} ✎</Button>
            <LocaleToggle label={t('language')} />
          </div>
        </div>
      </header>
      <main className="lb-main">
        <GameLibrary selectedId={gameId} onPick={(c) => setGameId(c.id)} />
        <aside className="lb-side">
          {entry && <RoomPanel key={entry.id} lobby={lobby} entry={entry} wantedPlayers={wantedPlayers} onWantedPlayers={setWantedPlayers} onOpen={onCreated} />}
          <div className="lb-join"><JoinByCode onJoin={(id, game) => void joinByCode(id, game)} /></div>
          {notFound && <p role="alert" className="lobby-error">{t('roomNotFound')}</p>}
          <div className="lb-join"><OpenRooms lobby={lobby} onJoin={onCreated} /></div>
        </aside>
      </main>
      <LobbyChat />
    </div>
  );
};
