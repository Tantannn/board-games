import { useRef, type ReactNode } from 'react';
import { Button } from '../controls/Button';
import { ExitButton } from '../dialogs/ExitButton';
import { InviteButton } from '../dialogs/InviteButton';
import { EmoteToasts } from '../emotes/EmoteButton';
import { HintToggle } from '../hints/HintToggle';
import type { Hint } from '../hints/hintLogic';
import { NextStep } from '../hints/NextStep';
import { TourButton } from '../tutorial/TourButton';
import { TutorialButton } from '../tutorial/TutorialButton';
import { ToolsMenu } from './ToolsMenu';
import { useTurnTitle } from '../useTurnTitle';
import { SoundToggle } from '../controls/SoundToggle';
import { LocaleToggle } from '../controls/LocaleToggle';
import './table.css';

interface TableShellProps {
  readonly title: string;
  /** Round, game-over line, extra counters. */
  readonly status: ReactNode;
  /** Whose turn; null once the game is over. */
  readonly turn: { readonly text: string; readonly mine: boolean } | null;
  /** What the viewer should do now; null hides the line. */
  readonly hint: Hint | null;
  readonly labels: {
    readonly rules: string; readonly close: string; readonly mute: string; readonly unmute: string;
  };
  readonly rules: ReactNode;
  readonly left: ReactNode;
  readonly right: ReactNode;
  /** The column holding a big board gets 3/4 of the width. */
  readonly wide?: 'left' | 'right';
  /** The right column is only reference (a log): move it under the table on mid-size screens. */
  readonly asideRight?: boolean;
}

export const TableShell = ({ title, status, turn, hint, labels, rules, left, right, wide, asideRight = false }: TableShellProps) => {
  useTurnTitle(turn?.mine ?? false, turn?.text ?? '');

  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <div className="tb-root">
      <header className="tb-status">
        <h1 className="tb-title">{title}</h1>
        {status}
        {turn && <span className={`tb-banner ${turn.mine ? 'tb-banner-me' : ''}`}>{turn.text}</span>}
        <span className="tb-spacer" />
        <ToolsMenu>
          <LocaleToggle />
          <SoundToggle muteLabel={labels.mute} unmuteLabel={labels.unmute} />
          <TutorialButton />
          <TourButton />
          <HintToggle />
          <Button size="sm" onClick={() => dialog.current?.showModal()}>{labels.rules}</Button>
          <InviteButton />
          <ExitButton />
        </ToolsMenu>
      </header>
      <NextStep hint={hint} />
      <EmoteToasts />
      <dialog ref={dialog} className="ui-dialog tb-rules">
        <h2>{title}</h2>
        {rules}
        <form method="dialog" className="ui-dialog-actions">
          <Button type="submit" variant="primary">{labels.close}</Button>
        </form>
      </dialog>
      <main className={`tb-main ${wide ? `tb-wide-${wide}` : ''} ${asideRight ? 'tb-aside' : ''}`}>
        <div className="tb-col">{left}</div>
        <div className="tb-col">{right}</div>
      </main>
    </div>
  );
};
