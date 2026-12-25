import { useState, type ComponentType } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import type { ChatLine } from '@/lib';
import { ChatBox, type ChatLabels } from './ChatBox';
import { toChatLine } from './chatLogic';
import { ChatSlotContext } from './chatSlot';
import { useGlobalChat, type GlobalChatConfig } from './useGlobalChat';

type Labels = ChatLabels & { readonly fallbackName: (sender: string) => string };

/** Adds text chat: the table's (boardgame.io's channel, cleared by a reload) plus the server-wide one. */
export const withChat = (Board: ComponentType<BoardProps>, labels: () => Labels, config: GlobalChatConfig): ComponentType<BoardProps> => {
  const Wrapped = (props: BoardProps) => {
    const { chatMessages, sendChatMessage, matchData, playerID, isConnected } = props;

    const global = useGlobalChat(config);

    const [slot, setSlot] = useState<HTMLElement | null>(null);

    const text = labels();
    const match = {
      lines: chatMessages.map(toChatLine).filter((l): l is ChatLine => l !== null),
      old: 0,
      me: playerID ?? null,
      connected: isConnected,
      nameOf: (sender: string) => matchData?.find((p) => String(p.id) === sender)?.name ?? text.fallbackName(sender),
      onSend: (message: string) => sendChatMessage({ text: message }),
    };

    return (
      <ChatSlotContext.Provider value={{ element: slot, attach: setSlot }}>
        <Board {...props} />
        <ChatBox feeds={{ match, global }} labels={text} />
      </ChatSlotContext.Provider>
    );
  };
  return Wrapped;
};
