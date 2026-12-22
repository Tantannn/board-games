import { useSyncExternalStore } from 'react';
import { isMuted, playSfx, setMuted, subscribeMuted } from '@/lib';
import { IconButton } from './IconButton';

interface SoundToggleProps {
  readonly muteLabel: string;
  readonly unmuteLabel: string;
}

// One setting for every game, saved in localStorage.
export const SoundToggle = ({ muteLabel, unmuteLabel }: SoundToggleProps) => {
  const muted = useSyncExternalStore(subscribeMuted, isMuted);

  return (
    <IconButton label={muted ? unmuteLabel : muteLabel} aria-pressed={muted}
      onClick={() => { setMuted(!muted); if (muted) playSfx('tick'); }}>
      {muted ? '🔇' : '🔊'}
    </IconButton>
  );
};
