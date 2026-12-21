import { t } from '../messages';
import { StallTags } from '../cards/StallTags';
import type { Draw } from '../types';
import { VendorCards } from '../cards/VendorCards';

interface TonightPanelProps {
  readonly draw: Draw | undefined;
}

export const TonightPanel = ({ draw }: TonightPanelProps) => (
  <section className="nm-panel">
    <h3>{t('tonight')}</h3>
    <p>{t('tonightSummary', { stalls: draw?.stalls.length ?? 0, vendors: draw?.vendors.length ?? 0 })}</p>
    <StallTags stalls={draw?.stalls ?? []} emptyText={t('tonightNone')} />
    <VendorCards vendors={draw?.vendors ?? []} />
  </section>
);
