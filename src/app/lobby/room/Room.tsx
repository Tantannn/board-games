import { useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { SocketIO } from 'boardgame.io/multiplayer';
import { Client } from 'boardgame.io/react';
import type { CatalogEntry } from '@/games';
import { tutorialOf } from '../../tutorialInfo';
import { loadSeat, type Seat } from '../api/seat';
import { t } from '../../messages';
import { SERVER_URL } from '../api/serverUrl';
import { ExitContext, InviteContext, TutorialContext, withChat, withEmotes } from '@/ui';
import { JoinForm } from './JoinForm';
import { WaitingRoom } from './WaitingRoom';

const lobby = new LobbyClient({ server: SERVER_URL });

const emoteLabels = () => ({ openLabel: t('emote'), senderLabel: (sender: string) => t('emoteFrom', { n: Number(sender) + 1 }) });

const chatLabels = () => ({
  title: t('chatTitle'), open: t('chatOpen'), close: t('chatClose'), send: t('chatSend'),
  placeholder: t('chatPlaceholder'), empty: t('chatEmpty'), unread: (n: number) => t('chatUnread', { n }),
  fallbackName: (sender: string) => t('emoteFrom', { n: Number(sender) + 1 }),
});

interface RoomProps {
  readonly entry: CatalogEntry;
  readonly matchID: string;
  readonly onExit: () => void;
}

export const Room = ({ entry, matchID, onExit }: RoomProps) => {
  // Lazy init: one client component per mounted room (Room is keyed by match in App).
  const [GameClient] = useState(() =>
    Client({ game: entry.game, board: withEmotes(withChat(entry.board, chatLabels), emoteLabels), multiplayer: SocketIO({ server: SERVER_URL }), debug: false }),
  );
  const [seat, setSeat] = useState<Seat | null>(() => loadSeat(matchID));

  if (seat) {
    return (
      <ExitContext.Provider value={{
        triggerLabel: t('quit'), title: t('quitTitle'), message: t('quitMessage'),
        confirmLabel: t('quitConfirm'), cancelLabel: t('quitCancel'), onConfirm: onExit,
      }}>
        <TutorialContext.Provider value={tutorialOf(entry)}>
        <InviteContext.Provider value={{
          code: matchID, url: window.location.href, roomLabel: t('roomCode'),
          copyLabel: t('copyInvite'), copiedLabel: t('copied'), failedLabel: t('copyFailed'), menuLabel: t('menu'),
        }}>
          <WaitingRoom lobby={lobby} entry={entry} matchID={matchID} me={seat.playerID}
            credentials={seat.credentials} onExit={onExit}>
            <GameClient matchID={matchID} playerID={seat.playerID} credentials={seat.credentials} />
          </WaitingRoom>
        </InviteContext.Provider>
        </TutorialContext.Provider>
      </ExitContext.Provider>
    );
  }

  return <JoinForm lobby={lobby} entry={entry} matchID={matchID} onJoined={setSeat} onExit={onExit} />;
};
