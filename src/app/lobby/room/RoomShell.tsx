import type { CSSProperties, ReactNode } from 'react';
import type { CatalogEntry } from '@/games';
import { Button } from '@/ui';
import { GameIcon } from '../home/GameIcon';
import { themeOf } from '../home/gameTheme';
import { LobbyChat } from '../chat/LobbyChat';
import { t } from '../../messages';
import '../theme.css';
import './room.css';

interface RoomShellProps {
  readonly entry: CatalogEntry;
  readonly onExit: () => void;
  readonly children: ReactNode;
}

/** Page frame of the pre-game screens: back button, the game's name, then the panels. */
export const RoomShell = ({ entry, onExit, children }: RoomShellProps) => {
  const theme = themeOf(entry.id);
  const style: CSSProperties = { '--card-accent': theme.accent };

  return (
    <div className="lb-root rm-root">
      <div className="rm-shell">
        <header className="rm-top">
          <Button onClick={onExit}>{t('back')}</Button>
          <div className="rm-brand">
            <span className="rm-emblem" style={style}><GameIcon id={entry.id} /></span>
            <div>
              <h1 className="rm-title">{entry.title}</h1>
              <span className="rm-meta">
                {t('playerRange', { min: entry.minPlayers, max: entry.maxPlayers })} • {t(theme.genre)}
              </span>
            </div>
          </div>
          <span className="rm-spacer" aria-hidden="true" />
        </header>
        {children}
      </div>
      <LobbyChat />
    </div>
  );
};
