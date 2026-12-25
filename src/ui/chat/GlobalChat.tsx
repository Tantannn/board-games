import { ChatBox, type ChatLabels } from './ChatBox';
import { useGlobalChat, type GlobalChatConfig } from './useGlobalChat';

/** The server-wide chat on its own, for screens outside a match. */
export const GlobalChat = ({ config, labels }: { readonly config: GlobalChatConfig; readonly labels: ChatLabels }) => {
  const feed = useGlobalChat(config);

  return <ChatBox feeds={{ global: feed }} labels={labels} />;
};
