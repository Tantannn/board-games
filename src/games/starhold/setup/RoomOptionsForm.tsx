import { t } from '../messages';
import {
  DEFAULT_ROLE_SETUP, NINE_CHOICES, parseRoleSetup, ROLE_MODES, SLOTS, type NineChoice, type RoleSetup, type SlotChoice,
} from '../draft/roleSetLogic';
import { DEFAULT_TIMER } from '../timer/timerLogic';
import { TimerSetupForm } from '../timer/TimerSetupForm';
import { Select } from '@/ui';

interface RoomOptionsFormProps {
  readonly value: unknown;
  readonly onChange: (setupData: unknown) => void;
}

export const DEFAULT_ROOM_OPTIONS = { timer: DEFAULT_TIMER, roles: DEFAULT_ROLE_SETUP };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

// Room options for STARHOLD: which role deck to play with, and the turn timer.
export const RoomOptionsForm = ({ value, onChange }: RoomOptionsFormProps) => {
  const base = isRecord(value) ? value : {};
  const roles = parseRoleSetup(value);

  const update = (next: RoleSetup) => onChange({ ...base, roles: next });
  const setSlot = (slot: number, choice: SlotChoice) =>
    update({ ...roles, custom: { ...roles.custom, slots: roles.custom.slots.map((c, i) => (i === slot - 1 ? choice : c)) } });

  return (
    <>
      <fieldset className="sh-timer-setup">
        <legend>{t('roles.title')}</legend>
        {ROLE_MODES.map((mode) => (
          <label key={mode} className="sh-timer-mode">
            <input type="radio" name="sh-role-mode" checked={roles.mode === mode} onChange={() => update({ ...roles, mode })} />
            {t(`roles.${mode}`)}
          </label>
        ))}
        {roles.mode === 'custom' && (
          <div className="sh-slots">
            {SLOTS.map((slot) => (
              <label key={slot} className="sh-slot">
                {t('roles.slot', { n: slot })}
                <Select value={roles.custom.slots[slot - 1]} onChange={(e) => setSlot(slot, e.target.value === 'expansion' ? 'expansion' : 'core')}>
                  <option value="core">{t('roles.core')}</option>
                  <option value="expansion">{t('roles.expansionShort')}</option>
                </Select>
              </label>
            ))}
            <label className="sh-slot">
              {t('roles.nine')}
              <Select value={roles.custom.nine}
                onChange={(e) => update({ ...roles, custom: { ...roles.custom, nine: e.target.value as NineChoice } })}>
                {NINE_CHOICES.map((n) => (
                  <option key={n} value={n}>{n === 'none' ? t('roles.none') : t(`role.${n === 'holoDesigner' ? 19 : 20}`)}</option>
                ))}
              </Select>
            </label>
          </div>
        )}
        <p className="sh-muted">{t('roles.rule')}</p>
      </fieldset>
      <TimerSetupForm value={value} onChange={onChange} />
    </>
  );
};
