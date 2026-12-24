import { useContext, useState, type ReactNode } from 'react';
import { Button } from '../controls/Button';
import { InviteContext } from '../dialogs/inviteContext';
import { EmoteButton } from '../emotes/EmoteButton';

interface ToolsMenuProps {
  /** Language, sound, rules, room code, quit: inline on wide screens, behind one button on phones. */
  readonly children: ReactNode;
}

export const ToolsMenu = ({ children }: ToolsMenuProps) => {
  const invite = useContext(InviteContext);

  const [open, setOpen] = useState(false);

  return (
    <>
      <EmoteButton />
      <Button size="sm" className="tb-menu-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {invite?.menuLabel ?? '⋯'}
      </Button>
      <div className="tb-tools" data-open={open}>{children}</div>
    </>
  );
};
