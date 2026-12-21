import { NumberStepper } from '@/ui';
import { t } from '../messages';
import { COIN_STEP } from './draftLogic';

interface CoinInputProps {
  readonly value: number;
  readonly max: number;
  readonly onChange: (coins: number) => void;
}

export const CoinInput = ({ value, max, onChange }: CoinInputProps) => (
  <NumberStepper label={`🪙 ${t('coins')}`} value={value} min={0} max={max} step={COIN_STEP}
    lessLabel={t('coinsLess')} moreLabel={t('coinsMore')} suffix={t('coinsOf', { max })} onChange={onChange} />
);
