import { ROLE, type RoleId } from '../../constants';
import type { LogEvent } from '../../types';

export const ROLE_ICON: Readonly<Record<RoleId, string>> = {
  1: '🎯', 2: '💻', 3: '🔀', 4: '👑', 5: '🛡️', 6: '💱', 7: '🔧', 8: '💥',
  11: '🧠', 12: '🛃', 13: '🕵️', 14: '💼', 15: '🤖', 16: '♻️', 17: '🚀', 18: '🤝', 19: '🎨', 20: '🏛️',
};

export interface ToastMeta { readonly icon: string; readonly role: RoleId | null }

/** Log events worth a pop-up for everyone; null = log only. */
export const toastMeta = (e: LogEvent): ToastMeta | null => {
  switch (e.kind) {
    case 'called': return { icon: ROLE_ICON[e.role], role: e.role };
    case 'skipped': return { icon: '⛔', role: e.role };
    case 'eliminated': return { icon: ROLE_ICON[ROLE.eliminator], role: ROLE.eliminator };
    case 'hacked':
    case 'hackSet': return { icon: ROLE_ICON[ROLE.hacker], role: ROLE.hacker };
    case 'swapped':
    case 'redrew': return { icon: ROLE_ICON[ROLE.dataBroker], role: ROLE.dataBroker };
    case 'chip': return { icon: ROLE_ICON[ROLE.commander], role: ROLE.commander };
    case 'destroyed': return e.via === 'warmonger'
      ? { icon: ROLE_ICON[ROLE.warmonger], role: ROLE.warmonger }
      : { icon: '☄️', role: null };
    case 'hijackSet': return { icon: ROLE_ICON[ROLE.neuralHijacker], role: ROLE.neuralHijacker };
    case 'hijacked': return { icon: ROLE_ICON[ROLE.neuralHijacker], role: ROLE.neuralHijacker };
    case 'tariff': return { icon: ROLE_ICON[ROLE.tariffDroid], role: ROLE.tariffDroid };
    case 'spied': return { icon: ROLE_ICON[ROLE.corporateSpy], role: ROLE.corporateSpy };
    case 'chipGiven':
    case 'tributePaid': return { icon: ROLE_ICON[ROLE.galacticCeo], role: ROLE.galacticCeo };
    case 'taxed': return { icon: ROLE_ICON[ROLE.aiOverseer], role: ROLE.aiOverseer };
    case 'refund': return { icon: ROLE_ICON[ROLE.nanoRecycler], role: ROLE.nanoRecycler };
    case 'scouted': return { icon: ROLE_ICON[ROLE.starScout], role: ROLE.starScout };
    case 'exchanged': return { icon: ROLE_ICON[ROLE.envoy], role: ROLE.envoy };
    case 'upgraded': return { icon: ROLE_ICON[ROLE.holoDesigner], role: ROLE.holoDesigner };
    case 'consul': return { icon: ROLE_ICON[ROLE.consul], role: ROLE.consul };
    case 'theater': return { icon: '🎭', role: null };
    case 'built': return { icon: '🏗️', role: null };
    case 'complete': return { icon: '🏁', role: null };
    case 'left': return { icon: '🚪', role: null };
    default: return null;
  }
};

/** Icon for any log row; events without a pop-up still get one. */
export const logIcon = (e: LogEvent): string => {
  const meta = toastMeta(e);
  if (meta) return meta.icon;
  if (e.kind === 'gather') return e.how === 'credits' ? '🪙' : '📦';
  if (e.kind === 'income') return '💰';
  return '🎲';
};
