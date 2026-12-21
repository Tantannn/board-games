import type { ComponentType } from 'react';
import type { Game } from 'boardgame.io';
import type { BoardProps } from 'boardgame.io/react';
import { NightMarket } from './night-market';
import { Board as NightMarketBoard, t as nightMarketT } from './night-market/client';

export interface CatalogEntry {
  id: string;
  title: string;
  game: Game;
  board: ComponentType<BoardProps>;
  minPlayers: number;
  maxPlayers: number;
}

// Client list: add each new game's logic + board here.
export const CATALOG: readonly CatalogEntry[] = [
  {
    id: 'night-market',
    title: nightMarketT('title'),
    game: NightMarket as Game,
    board: NightMarketBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 8,
  },
];
