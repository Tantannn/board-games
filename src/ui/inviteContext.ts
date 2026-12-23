import { createContext } from 'react';

export interface InviteInfo {
  readonly code: string;
  readonly url: string;
  readonly roomLabel: string;
  readonly copyLabel: string;
  readonly copiedLabel: string;
  readonly failedLabel: string;
}

/** The current room's code and link. Provided by the app shell; null outside a room. */
export const InviteContext = createContext<InviteInfo | null>(null);
