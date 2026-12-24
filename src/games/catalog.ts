import type { ComponentType } from 'react';
import type { Game } from 'boardgame.io';
import type { BoardProps } from 'boardgame.io/react';
import { NightMarket } from './night-market';
import { Starhold } from './starhold';
import { Caravan } from './caravan';
import { Cloudport } from './cloudport';
import { Reliquary } from './reliquary';
import { SevenMegastructures } from './seven-megastructures';
import { Embergate } from './embergate';
import { CrownAndDagger } from './crown-and-dagger';
import { SealedLetters } from './sealed-letters';
import { BloomAndThorn } from './bloom-and-thorn';
import { Board as BloomBoard, t as bloomT } from './bloom-and-thorn/client';
import { Board as SealedBoard, DEFAULT_SETUP as SEALED_SETUP, EditionForm as SealedForm, t as sealedT } from './sealed-letters/client';
import { Board as CrownBoard, t as crownT } from './crown-and-dagger/client';
import { Board as EmbergateBoard, t as embergateT } from './embergate/client';
import {
  Board as MegaBoard, DEFAULT_SETUP as MEGA_SETUP, RoomOptionsForm as MegaOptionsForm, t as megaT,
} from './seven-megastructures/client';
import { Board as ReliquaryBoard, t as reliquaryT } from './reliquary/client';
import { Board as CloudportBoard, t as cloudportT } from './cloudport/client';
import { Board as CaravanBoard, t as caravanT } from './caravan/client';
import {
  Board as StarholdBoard, DEFAULT_ROOM_OPTIONS as STARHOLD_OPTIONS, RoomOptionsForm as StarholdOptionsForm, t as starholdT,
} from './starhold/client';
import {
  Board as NightMarketBoard, DEFAULT_TIMER, t as nightMarketT, TimerSetupForm,
} from './night-market/client';

export interface SetupFormProps {
  readonly value: unknown;
  readonly onChange: (setupData: unknown) => void;
}

export interface CatalogEntry {
  id: string;
  title: string;
  /** One or two sentences shown under the game list when selected. */
  description: string;
  game: Game;
  board: ComponentType<BoardProps>;
  minPlayers: number;
  maxPlayers: number;
  /** Optional room options; the game parses setupData itself. */
  setupForm?: ComponentType<SetupFormProps>;
  defaultSetupData?: unknown;
}

// Client list: add each new game's logic + board here.
export const CATALOG: readonly CatalogEntry[] = [
  {
    id: 'night-market',
    title: nightMarketT('title'),
    description: nightMarketT('blurb'),
    game: NightMarket as Game,
    board: NightMarketBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 5,
    setupForm: TimerSetupForm,
    defaultSetupData: { timer: DEFAULT_TIMER },
  },
  {
    id: 'starhold',
    title: starholdT('title'),
    description: starholdT('blurb'),
    game: Starhold as Game,
    board: StarholdBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 8,
    setupForm: StarholdOptionsForm,
    defaultSetupData: STARHOLD_OPTIONS,
  },
  {
    id: 'caravan',
    title: caravanT('title'),
    description: caravanT('blurb'),
    game: Caravan as Game,
    board: CaravanBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 5,
  },
  {
    id: 'cloudport',
    title: cloudportT('title'),
    description: cloudportT('blurb'),
    game: Cloudport as Game,
    board: CloudportBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 5,
  },
  {
    id: 'reliquary',
    title: reliquaryT('title'),
    description: reliquaryT('blurb'),
    game: Reliquary as Game,
    board: ReliquaryBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 5,
  },
  {
    id: 'seven-megastructures',
    title: megaT('title'),
    description: megaT('blurb'),
    game: SevenMegastructures as Game,
    board: MegaBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 7,
    setupForm: MegaOptionsForm,
    defaultSetupData: MEGA_SETUP,
  },
  {
    id: 'embergate',
    title: embergateT('title'),
    description: embergateT('blurb'),
    game: Embergate as Game,
    board: EmbergateBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 4,
  },
  {
    id: 'crown-and-dagger',
    title: crownT('title'),
    description: crownT('blurb'),
    game: CrownAndDagger as Game,
    board: CrownBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 6,
  },
  {
    id: 'sealed-letters',
    title: sealedT('title'),
    description: sealedT('blurb'),
    game: SealedLetters as Game,
    board: SealedBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 6,
    setupForm: SealedForm,
    defaultSetupData: SEALED_SETUP,
  },
  {
    id: 'bloom-and-thorn',
    title: bloomT('title'),
    description: bloomT('blurb'),
    game: BloomAndThorn as Game,
    board: BloomBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 6,
  },
];
