import { t } from '../messages';
import {
  CLOCK_STEPS, MAX_STEP_SEC, MIN_STEP_SEC, parseTimer, TIMER_MODES, type TimerSettings,
} from './timerLogic';
import { NumberStepper } from '@/ui';

interface TimerSetupFormProps {
  readonly value: unknown;
  readonly onChange: (setupData: unknown) => void;
}

// Room options for STARHOLD: the lobby passes setupData through untouched.
export const TimerSetupForm = ({ value, onChange }: TimerSetupFormProps) => {
  const timer = parseTimer(value);

  const base = typeof value === 'object' && value !== null ? value : {};
  const update = (next: TimerSettings) => onChange({ ...base, timer: next });

  return (
    <fieldset className="sh-timer-setup">
      <legend>{t('timer.mode')}</legend>
      {TIMER_MODES.map((mode) => (
        <label key={mode} className="sh-timer-mode">
          <input type="radio" name="sh-timer-mode" checked={timer.mode === mode}
            onChange={() => update({ ...timer, mode })} />
          {t(`timer.${mode}`)}
        </label>
      ))}
      {timer.mode !== 'off' && CLOCK_STEPS.map((step) => (
        <NumberStepper key={step} label={t(`timer.${step}`)} value={timer.seconds[step]}
          min={MIN_STEP_SEC} max={MAX_STEP_SEC} step={15}
          lessLabel={t('timer.less')} moreLabel={t('timer.more')}
          onChange={(sec) => update({ ...timer, seconds: { ...timer.seconds, [step]: sec } })} />
      ))}
    </fieldset>
  );
};
