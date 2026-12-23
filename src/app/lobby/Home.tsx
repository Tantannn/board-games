import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { CATALOG, type CatalogEntry } from '@/games';
import { failed, IDLE, PENDING, type RequestState } from './requestState';
import { t } from '../messages';
import { SERVER_URL } from './serverUrl';
import { Button, NumberStepper, Pressable } from '@/ui';
import './lobby.css';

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

  const create = async () => {
    if (!entry || request.status === 'pending') return;
    setRequest(PENDING);
    try {
      const { matchID } = await lobby.createMatch(entry.id, {
        numPlayers: clampPlayers(numPlayers, entry),
        setupData: roomSetup,
      });
      onCreated(entry.id, matchID);
    } catch (e) {
      setRequest(failed(e, t('createFailed')));
    }
  };

  return (
    <main className="lobby-root">
      <h1 className="lobby-title">{t('appTitle')}</h1>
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
        {entry && (
          <NumberStepper label={t('players')} value={numPlayers} min={entry.minPlayers} max={entry.maxPlayers}
            lessLabel={t('fewerPlayers')} moreLabel={t('morePlayers')} onChange={setNumPlayers} />
        )}
        {SetupForm && <SetupForm value={roomSetup} onChange={setSetupData} />}
        <Button variant="primary" size="lg" disabled={request.status === 'pending'} onClick={() => void create()}>
          {request.status === 'pending' ? t('creating') : t('createRoom')}
        </Button>
        {request.status === 'error' && <p role="alert" className="lobby-error">{request.message}</p>}
      </section>
    </main>
  );
};
