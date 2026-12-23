import { GATE, type CargoId, type SpotId } from '../../constants';
import type { Ship } from '../../types';

/** Positions as percent of the board image (4:3), measured from the artwork. */
export interface Point { readonly x: number; readonly y: number }
export interface Box extends Point { readonly w: number; readonly h: number }

/** Lane A, space 0..13 (Launch Bay to Cloudgate). */
const LANE_A: readonly Point[] = [
  { x: 25.4, y: 79.8 }, { x: 25.6, y: 74.4 }, { x: 25.6, y: 70.9 }, { x: 24.8, y: 67.3 },
  { x: 22.9, y: 63.8 }, { x: 19.8, y: 60.2 }, { x: 16.4, y: 56.7 }, { x: 13.7, y: 53.0 },
  { x: 12.0, y: 49.4 }, { x: 11.5, y: 45.8 }, { x: 12.2, y: 42.3 }, { x: 13.4, y: 38.7 },
  { x: 15.75, y: 35.1 }, { x: 17.75, y: 31.5 },
];
const LANE_STEP_X = 19.375;

export const laneSpace = (lane: number, space: number): Point => {
  const p = LANE_A[Math.min(Math.max(space, 0), GATE)] ?? LANE_A[0] ?? { x: 0, y: 0 };
  return { x: p.x + lane * LANE_STEP_X, y: p.y };
};

const dock = (lane: number): Box => ({ x: 17.6 + lane * LANE_STEP_X, y: 24.6, w: 18, h: 7 });
const hangar = (x: number): Box => ({ x, y: 25.4, w: 6.6, h: 9.5 });
const DOCK_PADS: readonly Box[] = [dock(0), dock(1), dock(2)];
const HANGAR_SLOTS: readonly Box[] = [hangar(72.8), hangar(81.75), hangar(90.75)];

export const SPOT_BOX: Readonly<Record<SpotId, Box>> = {
  dockA: dock(0), dockB: dock(1), dockC: dock(2),
  hangarA: hangar(72.8), hangarB: hangar(81.75), hangarC: hangar(90.75),
  underwriter: { x: 10.9, y: 82.3, w: 7, h: 9 },
  navJunior: { x: 77.4, y: 72.75, w: 11, h: 12 },
  navChief: { x: 89.25, y: 72.75, w: 11, h: 12 },
  captain: { x: 77.4, y: 48.75, w: 6.5, h: 9.5 },
  mate: { x: 88.9, y: 48.6, w: 6.5, h: 9 },
};

/** Cell centres of the four Sky-Exchange rows, one per value in TRACK. */
const EXCHANGE_X: Readonly<Record<CargoId, readonly number[]>> = {
  brass: [22.2, 25.75, 29.25, 32.8, 36.3],
  amber: [40.9, 44.4, 48.0, 51.6, 55.1],
  silk: [59.7, 63.2, 66.8, 70.4, 73.9],
  aether: [78.5, 82.1, 85.5, 89.1, 92.6],
};
export const EXCHANGE_CELL = { y: 91.9, w: 4.6, h: 4.8 } as const;

export const exchangePoint = (cargo: CargoId, index: number): Point =>
  ({ x: EXCHANGE_X[cargo][index] ?? 0, y: EXCHANGE_CELL.y });

/** Where an airship's marker sits: lane i while sailing, then its dock or hangar berth. */
export const shipPoint = (ship: Ship, lane: number): Point => {
  const berth = ship.berth ?? 0;
  if (ship.status === 'dock') {
    const pad = DOCK_PADS[berth] ?? DOCK_PADS[0];
    return { x: (pad?.x ?? 0) - 5, y: pad?.y ?? 0 };
  }
  if (ship.status === 'hangar') {
    const slot = HANGAR_SLOTS[berth] ?? HANGAR_SLOTS[0];
    return { x: slot?.x ?? 0, y: slot?.y ?? 0 };
  }
  return laneSpace(lane, ship.space);
};

