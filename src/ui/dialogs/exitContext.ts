import { createContext } from 'react';
import type { ConfirmDialogProps } from './ConfirmDialog';

/** How to leave the current room. Provided by the app shell; null where there is nowhere to go. */
export const ExitContext = createContext<ConfirmDialogProps | null>(null);
