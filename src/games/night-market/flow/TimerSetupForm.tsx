import { NumberStepper } from '@/ui';
import { t } from '../messages';
import type { MarketStage } from '../types';
import { MAX_PHASE_SEC, MIN_PHASE_SEC, parseTimer, TIMER_MODES, type TimerSettings } from './timerLogic';

interface TimerSetupFormProps {
  readonly value: unknown;
  readonly onChange: (setupData: unknown) => void;
}

const STAGES = ['claim', 'draw', 'trade', 'place'] as const satisfies readonly MarketStage[];

// Room options for Night Market: the lobby passes setupData through untouched.
export const TimerSetupForm = ({ value, onChange }: TimerSetupFormProps) => {
  const timer = parseTimer(value);

  const update = (next: TimerSettings) => onChange({ timer: next });

  return (
    <fieldset className="nm-timer-setup">
      <legend>{t('timer.mode')}</legend>
      {TIMER_MODES.map((mode) => (
        <label key={mode} className="nm-timer-mode">
          <input type="radio" name="nm-timer-mode" checked={timer.mode === mode}
            onChange={() => update({ ...timer, mode })} />
          {t(`timer.${mode}`)}
        </label>
      ))}
      {timer.mode !== 'off' && STAGES.map((stage) => (
        <NumberStepper key={stage} label={t(`timer.${stage}`)} value={timer.seconds[stage]}
          min={MIN_PHASE_SEC} max={MAX_PHASE_SEC} step={15}
          lessLabel={t('timer.less')} moreLabel={t('timer.more')}
          onChange={(sec) => update({ ...timer, seconds: { ...timer.seconds, [stage]: sec } })} />
      ))}
    </fieldset>
  );
};
