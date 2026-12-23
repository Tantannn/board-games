import { t } from '../messages';
import { Collapsible } from '@/ui';
import { StallTags } from '../cards/StallTags';
import type { Draw } from '../types';
import { VendorCards } from '../cards/VendorCards';

interface TonightPanelProps {
  readonly draw: Draw | undefined;
}

export const TonightPanel = ({ draw }: TonightPanelProps) => (
  <Collapsible title={t('tonight')}>
    <p>{t('tonightSummary', { stalls: draw?.stalls.length ?? 0, vendors: draw?.vendors.length ?? 0 })}</p>
    <StallTags stalls={draw?.stalls ?? []} emptyText={t('tonightNone')} />
    <VendorCards vendors={draw?.vendors ?? []} />
  </Collapsible>
);
