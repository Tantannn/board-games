import { createContext } from 'react';

interface ChatSlot {
  readonly element: HTMLElement | null;
  readonly attach: (element: HTMLElement | null) => void;
}

/** Where a game's header takes the chat button, so it never floats over the table. Null outside a match. */
export const ChatSlotContext = createContext<ChatSlot | null>(null);
