import { createContext } from 'react';

export interface TutorialSlide {
  readonly title: string;
  readonly body: string;
  /** Screenshot URL, or null for a text-only slide. */
  readonly image: string | null;
}

/** One stop of the in-game tour: highlights the element tagged `data-tour="<target>"`. */
export interface TourStep {
  /** Value of the `data-tour` attribute to highlight; null = centered card, nothing highlighted. */
  readonly target: string | null;
  readonly title: string;
  readonly body: string;
}

export interface TutorialLabels {
  readonly open: string;
  readonly tour: string;
  readonly prev: string;
  readonly next: string;
  readonly done: string;
  readonly close: string;
  readonly step: (n: number, total: number) => string;
  /** The "Next step" line and its on/off switch. */
  readonly hintTitle: string;
  readonly hintWait: string;
  readonly hintShow: string;
  readonly hintsOn: string;
  readonly hintsOff: string;
}

export interface TutorialInfo {
  readonly title: string;
  readonly slides: readonly TutorialSlide[];
  /** Highlight-and-point tour of the live table; empty = no tour button. */
  readonly tour: readonly TourStep[];
  readonly labels: TutorialLabels;
}

/** The current game's "How to play" slides. Provided by the room; null outside one. */
export const TutorialContext = createContext<TutorialInfo | null>(null);
