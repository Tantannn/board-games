import { t } from '../messages';
import type { Draw } from '../types';
import { VendorChips } from '../VendorChips';

interface TonightPanelProps {
  readonly draw: Draw | undefined;
}

export const TonightPanel = ({ draw }: TonightPanelProps) => (
  <section className="nm-panel">
    <h3>{t('tonight')}</h3>
    <p>
      {draw && draw.stalls.length > 0
        ? t('tonightStalls', { list: draw.stalls.map((s) => s + 1).join(', ') })
        : t('tonightNone')}
    </p>
    <VendorChips vendors={draw?.vendors ?? []} />
  </section>
);
