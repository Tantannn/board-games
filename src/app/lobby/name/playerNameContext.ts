import { createContext, useContext } from 'react';

/** The name this browser plays under. App shows no screen before one is picked. */
export const PlayerNameContext = createContext('');

export const usePlayerName = (): string => useContext(PlayerNameContext);
