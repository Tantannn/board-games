import { t } from '../../messages';
import type { Bundle, VendorType } from '../../types';
import { VendorCards } from '../../cards/VendorCards';
import { subtractVendors } from '../../cards/vendorLogic';
import { CoinInput } from '../CoinInput';
import { addVendor, removeVendor, toggleStall } from '../draftLogic';
import { StallTags } from '../../cards/StallTags';

interface OfferSideProps {
  readonly tone: 'give' | 'get';
  readonly title: string;
  readonly bundle: Bundle;
  /** Full hand of the player this side takes cards from. */
  readonly hand: readonly VendorType[];
  /** undefined = the other player's coins are secret. */
  readonly maxCoins: number | undefined;
  readonly onChange: (b: Bundle) => void;
}

const HINTS = {
  give: { stalls: 'giveStallHint', pick: 'pickGive' },
  get: { stalls: 'getStallHint', pick: 'pickGet' },
} as const;

export const OfferSide = ({ tone, title, bundle, hand, maxCoins, onChange }: OfferSideProps) => (
  <div className={`nm-offer-side nm-offer-${tone}`}>
    <h4>{title}</h4>

    <div className="nm-offer-row">
      <span className="nm-offer-label">{t('stallsLabel')}</span>
      <StallTags stalls={bundle.stalls} emptyText={t(HINTS[tone].stalls)}
        onRemove={(s) => onChange(toggleStall(bundle, s))} />
    </div>

    <div className="nm-offer-row">
      <span className="nm-offer-label">{t('foodLabel')}</span>
      <VendorCards vendors={bundle.vendors} emptyText={t('noneYet')} onPick={(v) => onChange(removeVendor(bundle, v))} />
    </div>

    <CoinInput value={bundle.coins} max={maxCoins} onChange={(coins) => onChange({ ...bundle, coins })} />

    <p className="nm-muted">{t(HINTS[tone].pick)}</p>
    <VendorCards vendors={subtractVendors(hand, bundle.vendors)} emptyText={t('handEmpty')}
      onPick={(v) => onChange(addVendor(bundle, v))} />
  </div>
);
