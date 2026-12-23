import { createT } from '@/lib';
import type { TileId } from '../constants';
import type { ScoreKey } from '../types';
import { en } from './en';
import { vi } from './vi';

export type MessageKey = keyof typeof en;
export const t = createT(en, { vi });

export const tileName = (id: TileId): string => t(`tile.${id}`);
export const scoreName = (key: ScoreKey): string => t(`score.${key}`);
