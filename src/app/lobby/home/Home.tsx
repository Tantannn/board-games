import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { CATALOG, type CatalogEntry } from '@/games';
import { JoinByCode } from './JoinByCode';
import { OpenRooms } from './OpenRooms';
import { failed, IDLE, PENDING, type RequestState } from '../api/requestState';
import { t } from '../../messages';
import { SERVER_URL } from '../api/serverUrl';
import { Button, LocaleToggle, NumberStepper, Pressable } from '@/ui';
import '../lobby.css';

const lobby = new LobbyClient({ server: SERVER_URL });

const clampPlayers = (n: number, entry: CatalogEntry): number =>
  Math.min(entry.maxPlayers, Math.max(entry.minPlayers, Math.round(n) || entry.minPlayers));

interface HomeProps {
  readonly onCreated: (gameId: string, matchID: string) => void;
}

export const Home = ({ onCreated }: HomeProps) => {
  const [gameId, setGameId] = useState(CATALOG[0]?.id ?? '');
  const [numPlayers, setNumPlayers] = useState(4);
  const [setupData, setSetupData] = useState<unknown>(undefined);
  const [isPrivate, setIsPrivate] = useState(false);
  const [request, setRequest] = useState<RequestState>(IDLE);

  const entry = CATALOG.find((c) => c.id === gameId);
  const SetupForm = entry?.setupForm;
  const roomSetup = setupData ?? entry?.defaultSetupData;

  const pick = (next: CatalogEntry) => {
    if (next.id === gameId) return;
    setGameId(next.id);
    setSetupData(undefined);
    setNumPlayers((n) => clampPlayers(n, next));
  };

  // A link names its game; a bare code is looked up in every game.
  const joinByCode = async (matchID: string, linkGame: string | null) => {
    const candidates = linkGame ? [linkGame] : CATALOG.map((c) => c.id);
    for (const id of candidates) {
      const match = await lobby.getMatch(id, matchID).catch(() => null);
      if (match?.gameName === id) return onCreated(id, matchID);
    }
    setRequest(failed(null, t('roomNotFound')));
  };

  const create = async () => {
    if (!entry || request.status === 'pending') return;
    setRequest(PENDING);
    try {
      const { matchID } = await lobby.createMatch(entry.id, {
        numPlayers: clampPlayers(numPlayers, entry),
        setupData: roomSetup,
        unlisted: isPrivate,
      });
      onCreated(entry.id, matchID);
    } catch (e) {
      setRequest(failed(e, t('createFailed')));
    }
  };

  return (
    <main className="lobby-root">
      <h1 className="lobby-title">{t('appTitle')}</h1>
      <LocaleToggle label={t('language')} />
      <section className="lobby-panel">
        <div className="lobby-games" role="group" aria-label={t('game')}>
          {CATALOG.map((c) => (
            <Pressable key={c.id} className="lobby-game" aria-pressed={c.id === gameId} onClick={() => pick(c)}>
              <strong>{c.title}</strong>
              <span className="lobby-muted">{t('playerRange', { min: c.minPlayers, max: c.maxPlayers })}</span>
            </Pressable>
          ))}
        </div>
        {entry && <p className="lobby-desc">{entry.description}</p>}
        {entry && <OpenRooms lobby={lobby} gameId={entry.id} onJoin={(id) => onCreated(entry.id, id)} />}
        <JoinByCode onJoin={(id, game) => void joinByCode(id, game)} />
        {entry && (
          <NumberStepper label={t('players')} value={numPlayers} min={entry.minPlayers} max={entry.maxPlayers}
            lessLabel={t('fewerPlayers')} moreLabel={t('morePlayers')} onChange={setNumPlayers} />
        )}
        {SetupForm && <SetupForm value={roomSetup} onChange={setSetupData} />}
        <label className="lobby-check">
          <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} /> {t('privateRoom')}
        </label>
        <Button variant="primary" size="lg" disabled={request.status === 'pending'} onClick={() => void create()}>
          {request.status === 'pending' ? t('creating') : t('createRoom')}
        </Button>
        {request.status === 'error' && <p role="alert" className="lobby-error">{request.message}</p>}
      </section>
    </main>
  );
};
