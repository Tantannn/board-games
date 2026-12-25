import { useState } from 'react';
import { t } from '../../messages';
import { Button, NumberStepper } from '@/ui';

interface AmountControlProps {
  readonly label: string;
  readonly action: string;
  readonly min: number;
  readonly max: number;
  readonly onSubmit: (amount: number) => void;
  /** Text describing what the current amount would do. */
  readonly preview?: (amount: number) => string;
}

export const AmountControl = ({ label, action, min, max, onSubmit, preview }: AmountControlProps) => {
  const [amount, setAmount] = useState(min);

  const value = Math.max(min, Math.min(amount, max));

  return (
    <>
      <NumberStepper label={label} value={value} min={min} max={Math.max(min, max)}
        lessLabel={t('less')} moreLabel={t('more')} onChange={setAmount} />
      <Button variant="primary" data-hint="amount" disabled={min > max} onClick={() => onSubmit(value)}>{action}</Button>
      {preview && <p className="rq-preview" aria-live="polite">{preview(value)}</p>}
    </>
  );
};
