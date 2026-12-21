import { slotOf, type RoleId } from '../../constants';
import { t } from '../../messages';
import type { LogEvent } from '../../types';

const roleName = (id: RoleId): string => t(`role.${id}`);

export const describeLog = (e: LogEvent, nm: (id: string) => string): string => {
  switch (e.kind) {
    case 'draft': return t('log.draft', { round: e.round, list: e.up.map(roleName).join(', ') || t('none') });
    case 'called': return t('log.called', { n: slotOf(e.role), role: roleName(e.role), name: nm(e.player) });
    case 'eliminated': return t('log.eliminated', { name: nm(e.by), n: slotOf(e.role), role: roleName(e.role) });
    case 'skipped': return t('log.skipped', { n: slotOf(e.role), role: roleName(e.role), name: nm(e.player) });
    case 'hacked': return t('log.hacked', { to: nm(e.to), from: nm(e.from), n: e.credits });
    case 'hackSet': return t('log.hackSet', { name: nm(e.player) });
    case 'hijackSet': return t('log.hijackSet', { name: nm(e.player) });
    case 'hijacked': return t('log.hijacked', { name: nm(e.by), n: slotOf(e.role), role: roleName(e.role), holder: nm(e.holder) });
    case 'tariff': return t('log.tariff', { name: nm(e.player), from: nm(e.from) });
    case 'spied': return t('log.spied', { name: nm(e.player), target: nm(e.target) });
    case 'chipGiven': return t('log.chipGiven', { from: nm(e.from), to: nm(e.to) });
    case 'tributePaid': return t(`log.tributePaid.${e.what}`, { from: nm(e.from), to: nm(e.to) });
    case 'taxed': return t('log.taxed', { from: nm(e.from), to: nm(e.to) });
    case 'refund': return t('log.refund', { name: nm(e.player), n: e.credits });
    case 'scouted': return t(`log.scouted.${e.how}`, { name: nm(e.player) });
    case 'exchanged': return t('log.exchanged', { name: nm(e.player), mine: t(`sector.${e.mine}`), target: nm(e.target), theirs: t(`sector.${e.theirs}`), n: e.paid });
    case 'upgraded': return t('log.upgraded', { name: nm(e.player), n: e.count });
    case 'consul': return t('log.consul', { name: nm(e.player), n: e.credits });
    case 'gather': return t(`log.gather.${e.how}`, { name: nm(e.player) });
    case 'income': return t('log.income', { name: nm(e.player), n: e.credits });
    case 'built': return t('log.built', { name: nm(e.player), sector: t(`sector.${e.sector}`) });
    case 'destroyed': return t('log.destroyed', { name: nm(e.by), sector: t(`sector.${e.sector}`), target: nm(e.target) });
    case 'swapped': return t('log.swapped', { name: nm(e.player), target: nm(e.target) });
    case 'redrew': return t('log.redrew', { name: nm(e.player), n: e.count });
    case 'theater': return t('log.theater', { name: nm(e.player), target: nm(e.target) });
    case 'chip': return t('log.chip', { name: nm(e.player) });
    case 'complete': return t('log.complete', { name: nm(e.player) });
    case 'left': return t('log.left', { name: nm(e.player) });
  }
};
