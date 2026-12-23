import { Avatar } from './Avatar';
import { AVATAR_IDS, type AvatarId } from './avatarLogic';
import { Pressable } from '../controls/Pressable';

interface AvatarPickerProps {
  readonly value: AvatarId;
  readonly taken: ReadonlySet<AvatarId>;
  readonly label: string;
  /** Spoken name for each avatar, e.g. from the app's messages. */
  readonly nameOf: (id: AvatarId) => string;
  readonly takenLabel: string;
  readonly onChange: (id: AvatarId) => void;
}

export const AvatarPicker = ({ value, taken, label, nameOf, takenLabel, onChange }: AvatarPickerProps) => (
  <div className="ui-avatar-picker" role="group" aria-label={label}>
    {AVATAR_IDS.map((id) => (
      <Pressable key={id} className="ui-avatar-choice" aria-pressed={id === value} disabled={taken.has(id) && id !== value}
        aria-label={taken.has(id) ? `${nameOf(id)} (${takenLabel})` : nameOf(id)} onClick={() => onChange(id)}>
        <Avatar id={id} />
      </Pressable>
    ))}
  </div>
);
