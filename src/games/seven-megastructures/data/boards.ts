import type { Cost, MegastructureDef, StageDef, StageEffect } from '../types';
import type { ResourceId } from '../constants';

const cost = (...parts: [number, ResourceId][]): Cost => ({
  credits: 0,
  resources: Object.fromEntries(parts.map(([n, r]) => [r, n])),
});
const stage = (c: Cost, effect: StageEffect): StageDef => ({ cost: c, effect });
const p = (prestige: number): StageEffect => ({ prestige });

// From 7_megastructures_boards.csv.
export const MEGASTRUCTURES: readonly MegastructureDef[] = [
  {
    number: 1, start: 'plasma',
    sides: {
      A: [stage(cost([2, 'carbon']), p(3)), stage(cost([3, 'silicon']), { fleet: 2 }), stage(cost([4, 'plasma']), p(7))],
      B: [stage(cost([3, 'titanium']), { fleet: 1, prestige: 3, credits: 3 }), stage(cost([4, 'plasma']), { fleet: 1, prestige: 4, credits: 4 })],
    },
  },
  {
    number: 2, start: 'optics',
    sides: {
      A: [stage(cost([2, 'titanium']), p(3)), stage(cost([2, 'plasma']), { wild: 'raw' }), stage(cost([2, 'optics']), p(7))],
      B: [stage(cost([2, 'silicon']), { wild: 'raw' }), stage(cost([2, 'carbon']), { wild: 'refined' }), stage(cost([3, 'titanium']), p(7))],
    },
  },
  {
    number: 3, start: 'data',
    sides: {
      A: [stage(cost([2, 'titanium']), p(3)), stage(cost([2, 'carbon']), { credits: 9 }), stage(cost([2, 'data']), p(7))],
      B: [
        stage(cost([2, 'titanium']), { prestige: 2, credits: 4 }),
        stage(cost([2, 'carbon']), { prestige: 3, credits: 4 }),
        stage(cost([1, 'optics'], [1, 'data'], [1, 'nanoweave']), { prestige: 5, credits: 4 }),
      ],
    },
  },
  {
    number: 4, start: 'silicon',
    sides: {
      A: [stage(cost([2, 'silicon']), p(3)), stage(cost([3, 'carbon']), { wild: 'research' }), stage(cost([4, 'silicon']), p(7))],
      B: [
        stage(cost([1, 'silicon'], [1, 'nanoweave']), p(3)),
        stage(cost([2, 'carbon'], [1, 'optics']), { seventh: true }),
        stage(cost([3, 'silicon'], [1, 'data']), { wild: 'research' }),
      ],
    },
  },
  {
    number: 5, start: 'carbon',
    sides: {
      A: [stage(cost([2, 'carbon']), p(3)), stage(cost([2, 'titanium']), { freePerEpoch: true }), stage(cost([2, 'plasma']), p(7))],
      B: [stage(cost([2, 'carbon']), { rawDiscount: true }), stage(cost([2, 'titanium']), p(5)), stage(cost([2, 'plasma'], [1, 'nanoweave']), { copyPurple: true })],
    },
  },
  {
    number: 6, start: 'nanoweave',
    sides: {
      A: [stage(cost([2, 'silicon']), p(3)), stage(cost([3, 'plasma']), { revive: true }), stage(cost([2, 'nanoweave']), p(7))],
      B: [
        stage(cost([2, 'plasma']), { prestige: 2, revive: true }),
        stage(cost([3, 'silicon']), { prestige: 1, revive: true }),
        stage(cost([1, 'optics'], [1, 'data'], [1, 'nanoweave']), { revive: true }),
      ],
    },
  },
  {
    number: 7, start: 'titanium',
    sides: {
      A: [stage(cost([2, 'titanium']), p(3)), stage(cost([3, 'carbon']), p(5)), stage(cost([4, 'titanium']), p(7))],
      B: [
        stage(cost([2, 'carbon']), p(3)),
        stage(cost([3, 'titanium']), p(5)),
        stage(cost([3, 'silicon']), p(5)),
        stage(cost([4, 'titanium'], [1, 'data']), p(7)),
      ],
    },
  },
];
