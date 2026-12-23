import { useId, type ReactNode } from 'react';
import { IconButton } from './IconButton';
import { clampStep } from './stepperLogic';

export interface NumberStepperProps {
  readonly label: ReactNode;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly onChange: (value: number) => void;
  /** Accessible names for − / + (i18n lives with the caller). */
  readonly lessLabel: string;
  readonly moreLabel: string;
  readonly suffix?: ReactNode;
}

// − [ n ] + with one clamp for buttons, typing and blur.
export const NumberStepper = (props: NumberStepperProps) => {
  const { label, value, min, max, step = 1, onChange, lessLabel, moreLabel, suffix } = props;

  const id = useId();

  return (
    <div className="ui-stepper">
      <label htmlFor={id} className="ui-stepper-label">{label}</label>
      <IconButton label={lessLabel} disabled={value <= min} onClick={() => onChange(clampStep(value - step, min, max))}>−</IconButton>
      <input id={id} type="number" inputMode="numeric" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(clampStep(Number(e.target.value), min, max))} />
      <IconButton label={moreLabel} disabled={value >= max} onClick={() => onChange(clampStep(value + step, min, max))}>+</IconButton>
      {suffix !== undefined && <span className="ui-stepper-suffix">{suffix}</span>}
    </div>
  );
};
