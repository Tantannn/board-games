import { NumberStepper } from '@/ui';
import { EXTRA_ROLES, MAX_DAY_MINUTES, MIN_DAY_MINUTES, ROLE_GLYPH, type ExtraRole } from '../constants';
import { t } from '../messages';
import { parseSetup, type SetupOptions } from './setupLogic';

interface SetupFormProps {
  readonly value: unknown;
  readonly onChange: (setupData: unknown) => void;
}

const DECKS = ['recommended', 'custom'] as const satisfies readonly SetupOptions['deck'][];

// Room options: which roles may join the deck, and how long the day lasts.
export const SetupForm = ({ value, onChange }: SetupFormProps) => {
  const options = parseSetup(value);

  const update = (patch: Partial<SetupOptions>) => onChange({ ...options, ...patch });
  const toggle = (role: ExtraRole) => update({
    extras: options.extras.includes(role) ? options.extras.filter((r) => r !== role) : [...options.extras, role],
  });

  return (
    <fieldset className="fl-setup">
      <legend>{t('setup.deck')}</legend>
      {DECKS.map((deck) => (
        <label key={deck} className="fl-setup-row">
          <input type="radio" name="fl-deck" checked={options.deck === deck} onChange={() => update({ deck })} />
          {t(`setup.${deck}`)}
        </label>
      ))}
      {options.deck === 'custom' && (
        <>
          {EXTRA_ROLES.map((role) => (
            <label key={role} className="fl-setup-row fl-setup-extra">
              <input type="checkbox" checked={options.extras.includes(role)} onChange={() => toggle(role)} />
              {ROLE_GLYPH[role]} {t(`role.${role}`)}{role === 'bellringer' ? ' ×2' : ''}
            </label>
          ))}
          <p className="fl-setup-note">{t('setup.customNote')}</p>
        </>
      )}
      <NumberStepper label={t('setup.minutes')} value={options.dayMinutes} min={MIN_DAY_MINUTES} max={MAX_DAY_MINUTES}
        lessLabel={t('setup.less')} moreLabel={t('setup.more')} onChange={(dayMinutes) => update({ dayMinutes })} />
    </fieldset>
  );
};
