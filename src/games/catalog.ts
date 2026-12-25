import type { ComponentType } from 'react';
import type { Game } from 'boardgame.io';
import type { BoardProps } from 'boardgame.io/react';
import type { TourStep, TutorialSlide } from '@/ui';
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
import { FalseLight } from './false-light';
import { Board as LightBoard, DEFAULT_SETUP as LIGHT_SETUP, SetupForm as LightForm, t as lightT, TOUR as LightTour, TUTORIAL as LightTutorial, previewArt as LightPreview } from './false-light/client';
import { Board as BloomBoard, t as bloomT, TOUR as BloomTour, TUTORIAL as BloomTutorial, previewArt as BloomPreview, } from './bloom-and-thorn/client';
import { Board as SealedBoard, DEFAULT_SETUP as SEALED_SETUP, EditionForm as SealedForm, t as sealedT, TOUR as SealedTour, TUTORIAL as SealedTutorial, previewArt as SealedPreview, } from './sealed-letters/client';
import { Board as CrownBoard, t as crownT, TOUR as CrownTour, TUTORIAL as CrownTutorial, previewArt as CrownPreview, } from './crown-and-dagger/client';
import { Board as EmbergateBoard, t as embergateT, TOUR as EmbergateTour, TUTORIAL as EmbergateTutorial, previewArt as EmbergatePreview, } from './embergate/client';
import {
  Board as MegaBoard, DEFAULT_SETUP as MEGA_SETUP, RoomOptionsForm as MegaOptionsForm, t as megaT, TOUR as MegaTour, TUTORIAL as MegaTutorial, previewArt as MegaPreview, } from './seven-megastructures/client';
import { Board as ReliquaryBoard, t as reliquaryT, TOUR as ReliquaryTour, TUTORIAL as ReliquaryTutorial, previewArt as ReliquaryPreview, } from './reliquary/client';
import { Board as CloudportBoard, t as cloudportT, TOUR as CloudportTour, TUTORIAL as CloudportTutorial, previewArt as CloudportPreview, } from './cloudport/client';
import { Board as CaravanBoard, t as caravanT, TOUR as CaravanTour, TUTORIAL as CaravanTutorial, previewArt as CaravanPreview, } from './caravan/client';
import {
  Board as StarholdBoard, DEFAULT_ROOM_OPTIONS as STARHOLD_OPTIONS, RoomOptionsForm as StarholdOptionsForm, t as starholdT, TOUR as StarholdTour, TUTORIAL as StarholdTutorial, previewArt as StarholdPreview, } from './starhold/client';
import {
  Board as NightMarketBoard, DEFAULT_TIMER, t as nightMarketT, TimerSetupForm, TOUR as NightMarketTour, TUTORIAL as NightMarketTutorial, previewArt as NightMarketPreview, } from './night-market/client';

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
  /** "How to play" slides; the game shows no tutorial button when absent. */
  tutorial?: readonly TutorialSlide[];
  /** In-game tour: steps point at elements tagged `data-tour`. */
  tour?: readonly TourStep[];
  /** Picture of the table for the lobby panel. */
  preview?: string | null;
}

// Client list: add each new game's logic + board here.
export const CATALOG: readonly CatalogEntry[] = [
  {
    id: 'night-market',
    tutorial: NightMarketTutorial,
    tour: NightMarketTour,
    preview: NightMarketPreview(),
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
    tutorial: StarholdTutorial,
    tour: StarholdTour,
    preview: StarholdPreview(),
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
    tutorial: CaravanTutorial,
    tour: CaravanTour,
    preview: CaravanPreview(),
    title: caravanT('title'),
    description: caravanT('blurb'),
    game: Caravan as Game,
    board: CaravanBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 5,
  },
  {
    id: 'cloudport',
    tutorial: CloudportTutorial,
    tour: CloudportTour,
    preview: CloudportPreview(),
    title: cloudportT('title'),
    description: cloudportT('blurb'),
    game: Cloudport as Game,
    board: CloudportBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 5,
  },
  {
    id: 'reliquary',
    tutorial: ReliquaryTutorial,
    tour: ReliquaryTour,
    preview: ReliquaryPreview(),
    title: reliquaryT('title'),
    description: reliquaryT('blurb'),
    game: Reliquary as Game,
    board: ReliquaryBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 5,
  },
  {
    id: 'seven-megastructures',
    tutorial: MegaTutorial,
    tour: MegaTour,
    preview: MegaPreview(),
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
    tutorial: EmbergateTutorial,
    tour: EmbergateTour,
    preview: EmbergatePreview(),
    title: embergateT('title'),
    description: embergateT('blurb'),
    game: Embergate as Game,
    board: EmbergateBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 4,
  },
  {
    id: 'crown-and-dagger',
    tutorial: CrownTutorial,
    tour: CrownTour,
    preview: CrownPreview(),
    title: crownT('title'),
    description: crownT('blurb'),
    game: CrownAndDagger as Game,
    board: CrownBoard as ComponentType<BoardProps>,
    minPlayers: 2,
    maxPlayers: 6,
  },
  {
    id: 'sealed-letters',
    tutorial: SealedTutorial,
    tour: SealedTour,
    preview: SealedPreview(),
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
    tutorial: BloomTutorial,
    tour: BloomTour,
    preview: BloomPreview(),
    title: bloomT('title'),
    description: bloomT('blurb'),
    game: BloomAndThorn as Game,
    board: BloomBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 6,
  },
  {
    id: 'false-light',
    tutorial: LightTutorial,
    tour: LightTour,
    preview: LightPreview(),
    title: lightT('title'),
    description: lightT('blurb'),
    game: FalseLight as Game,
    board: LightBoard as ComponentType<BoardProps>,
    minPlayers: 3,
    maxPlayers: 10,
    setupForm: LightForm,
    defaultSetupData: LIGHT_SETUP,
  },
];
