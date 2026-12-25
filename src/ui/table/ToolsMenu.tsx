import { useContext, useState, type ReactNode } from 'react';
import { Button } from '../controls/Button';
import { ChatSlotContext } from '../chat/chatSlot';
import { InviteContext } from '../dialogs/inviteContext';

interface ToolsMenuProps {
  /** Language, sound, rules, room code, quit: inline on wide screens, behind one button on phones. */
  readonly children: ReactNode;
}

export const ToolsMenu = ({ children }: ToolsMenuProps) => {
  const invite = useContext(InviteContext);
  const chatSlot = useContext(ChatSlotContext);

  const [open, setOpen] = useState(false);

  return (
    <>
      {chatSlot && <span ref={chatSlot.attach} className="ui-chat-slot" />}
      <Button size="sm" className="tb-menu-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {invite?.menuLabel ?? '⋯'}
      </Button>
      <div className="tb-tools" data-open={open}>{children}</div>
    </>
  );
};
