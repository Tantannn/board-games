import { createT } from '@/lib';
import { en } from './en';
import { vi } from './vi';

export type MessageKey = keyof typeof en;
export const t = createT(en, { vi });

/** Looks up a name by its dynamic id (system, card, lore…); the catalogue is checked by the messages test. */
export const nameOf = (prefix: string, id: string): string => t(`${prefix}.${id}` as MessageKey);
