import type { ComponentType } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { ChatBox, type ChatLabels } from './ChatBox';
import { toChatLine, type ChatLine } from './chatLogic';

type Labels = ChatLabels & { readonly fallbackName: (sender: string) => string };

/** Adds text chat over boardgame.io's built-in channel. History is per connection (a reload clears it). */
export const withChat = (Board: ComponentType<BoardProps>, labels: () => Labels): ComponentType<BoardProps> => {
  const Wrapped = (props: BoardProps) => {
    const { chatMessages, sendChatMessage, matchData, playerID, isConnected } = props;

    const text = labels();
    const lines = chatMessages.map(toChatLine).filter((l): l is ChatLine => l !== null);
    const nameOf = (sender: string) => matchData?.find((p) => String(p.id) === sender)?.name ?? text.fallbackName(sender);

    return (
      <>
        <Board {...props} />
        <ChatBox lines={lines} me={playerID ?? null} connected={isConnected} nameOf={nameOf}
          onSend={(message) => sendChatMessage({ text: message })} labels={text} />
      </>
    );
  };
  return Wrapped;
};
