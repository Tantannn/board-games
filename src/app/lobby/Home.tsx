import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { CATALOG, type CatalogEntry } from '@/games';
import { failed, IDLE, PENDING, type RequestState } from './requestState';
import { t } from '../messages';
import { SERVER_URL } from './serverUrl';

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
    <main className="app-root">
      <h1>{t('appTitle')}</h1>
      <section className="app-panel">
        <label>{t('game')}{' '}
          <select value={gameId} onChange={(e) => {
            setGameId(e.target.value);
            setSetupData(undefined);
          }}>
            {CATALOG.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>{' '}
        {entry && (
          <label>{t('players')}{' '}
            <input type="number" min={entry.minPlayers} max={entry.maxPlayers} value={numPlayers}
              onChange={(e) => setNumPlayers(Number(e.target.value))}
              onBlur={() => setNumPlayers(clampPlayers(numPlayers, entry))} />
          </label>
        )}{' '}
        {SetupForm && <SetupForm value={roomSetup} onChange={setSetupData} />}
        <button type="button" className="app-primary" disabled={request.status === 'pending'} onClick={() => void create()}>
          {request.status === 'pending' ? t('creating') : t('createRoom')}
        </button>
        {request.status === 'error' && <p role="alert">{request.message}</p>}
      </section>
    </main>
  );
};
