import { useState } from 'react';
import type { LobbyClient } from 'boardgame.io/client';
import type { CatalogEntry } from '@/games';
import { Button, NumberStepper, TutorialButton } from '@/ui';
import { failed, IDLE, PENDING, type RequestState } from '../api/requestState';
import { t } from '../../messages';
import { tutorialOf } from '../../tutorialInfo';
import { GameIcon } from './GameIcon';
import { themeOf } from './gameTheme';
import { OpenRooms } from './OpenRooms';
import { usePreviews } from './usePreviews';


const clampPlayers = (n: number, entry: CatalogEntry): number =>
  Math.min(entry.maxPlayers, Math.max(entry.minPlayers, Math.round(n) || entry.minPlayers));

interface RoomPanelProps {
  readonly lobby: LobbyClient;
  readonly entry: CatalogEntry;
  /** Player count the user asked for; kept by Home across games and clamped to this game's range. */
  readonly wantedPlayers: number;
  readonly onWantedPlayers: (n: number) => void;
  readonly onOpen: (gameId: string, matchID: string) => void;
}

/** Selected game: what it is, how to start a room, and which rooms are waiting. Remount per game (`key`). */
export const RoomPanel = ({ lobby, entry, wantedPlayers, onWantedPlayers, onOpen }: RoomPanelProps) => {
  const [showPreview, setShowPreview] = usePreviews();

  const [setupData, setSetupData] = useState<unknown>(undefined);
  const [isPrivate, setIsPrivate] = useState(false);
  const [request, setRequest] = useState<RequestState>(IDLE);

  const numPlayers = clampPlayers(wantedPlayers, entry);
  const SetupForm = entry.setupForm;
  const roomSetup = setupData ?? entry.defaultSetupData;
  const theme = themeOf(entry.id);

  const create = async () => {
    if (request.status === 'pending') return;
    setRequest(PENDING);
    try {
      const { matchID } = await lobby.createMatch(entry.id, {
        numPlayers: clampPlayers(numPlayers, entry),
        setupData: roomSetup,
        unlisted: isPrivate,
      });
      onOpen(entry.id, matchID);
    } catch (e) {
      setRequest(failed(e, t('createFailed')));
    }
  };

  return (
    <div className="lb-panel">
      <div className="lb-panel-bar" />
      <div className="lb-panel-body">
        <div className="lb-detail-head">
          <span className="lb-detail-icon"><GameIcon id={entry.id} size={26} /></span>
          <div>
            <h2 className="lb-detail-title">{entry.title}</h2>
            <div className="lb-chips">
              <span className="lb-chip">{t('playerRange', { min: entry.minPlayers, max: entry.maxPlayers })}</span>
              <span className="lb-chip lb-chip-genre">{t(theme.genre)}</span>
            </div>
          </div>
        </div>
        {showPreview && entry.preview && <img className="lb-preview" src={entry.preview} alt={t('previewAlt', { name: entry.title })} />}
        <p className="lb-detail-desc">{entry.description}</p>
        <div className="lb-learn">
          <TutorialButton info={tutorialOf(entry)} size="md" />
          <label className="lb-switch">
            <input type="checkbox" role="switch" checked={showPreview} onChange={(e) => setShowPreview(e.target.checked)} />
            <span>{t('showPreviews')}</span>
          </label>
        </div>
        <hr className="lb-divider" />
        <div className="lb-create">
          <NumberStepper label={t('players')} value={numPlayers} min={entry.minPlayers} max={entry.maxPlayers}
            lessLabel={t('fewerPlayers')} moreLabel={t('morePlayers')} onChange={onWantedPlayers}
            suffix={t('seatsHint', { min: entry.minPlayers, max: entry.maxPlayers })} />
          <div className="lb-seats" aria-hidden="true">
            {Array.from({ length: entry.maxPlayers }, (_, i) => (
              <span key={i} className={i < numPlayers ? 'lb-seat lb-seat-on' : 'lb-seat'} />
            ))}
          </div>
          {SetupForm && <SetupForm value={roomSetup} onChange={setSetupData} />}
          <label className="lb-toggle">
            <span>
              <strong>{t('privateTitle')}</strong>
              <small>{t('privateHint')}</small>
            </span>
            <input type="checkbox" role="switch" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
          </label>
          <Button variant="primary" size="lg" disabled={request.status === 'pending'} onClick={() => void create()}>
            {request.status === 'pending' ? t('creating') : `+ ${t('createRoom')}`}
          </Button>
          {request.status === 'error' && <p role="alert" className="lobby-error">{request.message}</p>}
        </div>
        <hr className="lb-divider" />
        <OpenRooms lobby={lobby} gameId={entry.id} onJoin={(id) => onOpen(entry.id, id)} />
      </div>
    </div>
  );
};
