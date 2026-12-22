import { NumberStepper } from '@/ui';
import { COIN_STEP } from '../constants';
import { t } from '../messages';

interface CoinInputProps {
  readonly value: number;
  /** undefined = secret: the server checks it. */
  readonly max: number | undefined;
  readonly onChange: (coins: number) => void;
}

const UNKNOWN_MAX = 500;

export const CoinInput = ({ value, max, onChange }: CoinInputProps) => (
  <NumberStepper label={`🪙 ${t('coins')}`} value={value} min={0} max={max ?? UNKNOWN_MAX} step={COIN_STEP}
    lessLabel={t('coinsLess')} moreLabel={t('coinsMore')} suffix={max === undefined ? t('coinsSecret') : t('coinsOf', { max })}
    onChange={onChange} />
);
