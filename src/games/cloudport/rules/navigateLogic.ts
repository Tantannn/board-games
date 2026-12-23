import type { NavShift, Ship } from '../types';

const LIMITS = {
  navJunior: { total: 1, each: 1 },
  navChief: { total: 2, each: 2 },
} as const;

export const navRange = (role: keyof typeof LIMITS): number => LIMITS[role].each;

/** Junior: one airship by 1. Chief: one airship by up to 2, or two airships by 1 each. Empty = stay. */
export const isLegalShift = (
  role: keyof typeof LIMITS, ships: readonly Ship[], shifts: readonly NavShift[],
): boolean => {
  const { total, each } = LIMITS[role];
  const distinct = new Set(shifts.map((s) => s.ship)).size === shifts.length;
  const spent = shifts.reduce((sum, s) => sum + Math.abs(s.delta), 0);
  return distinct && spent <= total && shifts.every((s) => {
    const ship = ships[s.ship];
    return ship?.status === 'sailing' && Number.isInteger(s.delta) && s.delta !== 0
      && Math.abs(s.delta) <= each && ship.space + s.delta >= 0;
  });
};
