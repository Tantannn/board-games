import { useState, type ReactNode } from 'react';
import type { SeatStatus } from '@/lib';
import type { AvatarId } from '@/ui';
import type { LightMoves, LightView } from '../../types';
import { SeatsPanel } from '../players/SeatsPanel';
import { ActionPanel } from './ActionPanel';
import { canPick, NO_PICKS, pickMode, pickPlayer, pickSlot } from './pickLogic';
import { TidePanel } from './TidePanel';

interface PlayAreaProps {
  readonly G: LightView;
  /** Null for a spectator. */
  readonly me: string | null;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
  readonly moves: LightMoves;
  /** Shown between the banner and the table: your own card and notes. */
  readonly children: ReactNode;
}

/** Cards are marked on the table and confirmed in the banner. Give it a `key` per step so marks never carry over. */
export const PlayArea = ({ G, me, names, avatars, status, moves, children }: PlayAreaProps) => {
  const [picks, setPicks] = useState(NO_PICKS);

  const mode = me === null ? null : pickMode(G.stage);
  const onPlayer = mode !== null && canPick(mode, 'players') ? (id: string) => setPicks(pickPlayer(mode, picks, id)) : null;
  const onSlot = mode !== null && canPick(mode, 'slots') ? (slot: number) => setPicks(pickSlot(mode, picks, slot)) : null;

  return (
    <>
      <ActionPanel G={G} me={me} names={names} picks={picks} moves={moves} onDone={() => setPicks(NO_PICKS)} />
      {children}
      <SeatsPanel G={G} me={me} names={names} avatars={avatars} status={status} marked={picks.players} onPick={onPlayer} />
      <TidePanel tide={G.reveal?.tide ?? null} marked={picks.slots} onPick={onSlot} />
    </>
  );
};
