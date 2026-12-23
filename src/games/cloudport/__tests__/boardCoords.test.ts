import { describe, expect, it } from 'vitest';
import { CARGO_IDS, GATE, SPOT_IDS, TRACK } from '../constants';
import { EXCHANGE_CELL, SPOT_BOX, exchangePoint, laneSpace, shipPoint } from '../table/board/boardCoords';
import type { Ship } from '../types';

const ship = (over: Partial<Ship>): Ship =>
  ({ cargo: 'brass', space: 0, status: 'sailing', berth: null, crew: [], plundered: false, ...over });

const inside = (n: number) => n >= 0 && n <= 100;

describe('board coordinates', () => {
  it('places every space of every lane on the board', () => {
    for (let lane = 0; lane < 3; lane++) {
      for (let space = 0; space <= GATE; space++) {
        const p = laneSpace(lane, space);
        expect(inside(p.x) && inside(p.y)).toBe(true);
      }
    }
  });

  it('climbs each lane from the launch bay to the cloudgate', () => {
    expect(laneSpace(0, GATE).y).toBeLessThan(laneSpace(0, 0).y);
    expect(laneSpace(1, 5).x - laneSpace(0, 5).x).toBeCloseTo(laneSpace(2, 5).x - laneSpace(1, 5).x);
  });

  it('has a box for every spot, inside the board', () => {
    for (const spot of SPOT_IDS) {
      const b = SPOT_BOX[spot];
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w / 2).toBeLessThanOrEqual(100);
      expect(b.y + b.h / 2).toBeLessThanOrEqual(100);
    }
  });

  it('has one exchange cell per cargo and track value, left to right', () => {
    for (const cargo of CARGO_IDS) {
      const xs = TRACK.map((_, i) => exchangePoint(cargo, i).x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
      expect(xs.every((x) => x > 0)).toBe(true);
    }
    expect(EXCHANGE_CELL.y).toBeGreaterThan(80);
  });

  it('moves a ship marker to its berth on arrival', () => {
    expect(shipPoint(ship({ space: 4 }), 1)).toEqual(laneSpace(1, 4));
    expect(shipPoint(ship({ status: 'hangar', berth: 2 }), 0).x).toBeGreaterThan(80);
    expect(shipPoint(ship({ status: 'dock', berth: 1 }), 0).y).toBeLessThan(30);
  });
});
