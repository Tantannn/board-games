import { t } from '../messages';
import { clampCoins, COIN_STEP } from './draftLogic';

interface CoinInputProps {
  readonly value: number;
  readonly max: number;
  readonly onChange: (coins: number) => void;
}

export const CoinInput = ({ value, max, onChange }: CoinInputProps) => (
  <div className="nm-coin-input">
    <span className="nm-coin-label">🪙 {t('coins')}</span>
    <button type="button" className="nm-step" aria-label={t('coinsLess')} disabled={value <= 0}
      onClick={() => onChange(clampCoins(value - COIN_STEP, max))}>−</button>
    <input type="number" inputMode="numeric" min={0} max={max} step={COIN_STEP} value={value}
      aria-label={t('coins')} onChange={(e) => onChange(clampCoins(Number(e.target.value), max))} />
    <button type="button" className="nm-step" aria-label={t('coinsMore')} disabled={value >= max}
      onClick={() => onChange(clampCoins(value + COIN_STEP, max))}>+</button>
    <span className="nm-muted">{t('coinsOf', { max })}</span>
  </div>
);
