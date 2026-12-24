import { createContext } from 'react';

export const EMOTES = ['👍', '👏', '😂', '😮', '😡', '🙏', '🤔', '😭'] as const;
export type Emote = (typeof EMOTES)[number];

export interface EmoteEvent {
  readonly id: string;
  readonly sender: string;
  readonly emote: Emote;
  /** When this client received it, in ms. */
  readonly at: number;
}

export interface EmoteInfo {
  /** This client's seat id. */
  readonly me: string | null;
  /** Emotes sent after this client mounted (older chat history is dropped). */
  readonly events: readonly EmoteEvent[];
  /** False while the socket is (re)connecting: a reaction sent now would be lost. */
  readonly connected: boolean;
  readonly send: (emote: Emote) => void;
  readonly openLabel: string;
  /** Text for a received emote, e.g. "Player 2". */
  readonly senderLabel: (sender: string) => string;
}

/** Quick reactions between players. Provided by the app shell; null outside a room. */
export const EmoteContext = createContext<EmoteInfo | null>(null);

export const isEmote = (x: unknown): x is Emote => EMOTES.some((e) => e === x);
