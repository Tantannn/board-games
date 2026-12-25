import { GlobalChat } from '@/ui';
import { SERVER_URL } from '../api/serverUrl';
import { usePlayerName } from '../name/playerNameContext';
import { chatLabels } from './chatLabels';

/** Global chat for every screen before the game starts. */
export const LobbyChat = () => {
  const name = usePlayerName();

  return <GlobalChat config={{ serverUrl: SERVER_URL, name }} labels={chatLabels()} />;
};
