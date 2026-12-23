import { createT } from '@/lib';
import { en } from './en';
import { vi } from './vi';

export type MessageKey = keyof typeof en;
export const t = createT(en, { vi });
