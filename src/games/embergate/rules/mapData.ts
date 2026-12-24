import type { Res } from '../constants';

export interface SysDef {
  readonly id: string;
  readonly cluster: number;
  readonly kind: 'planet' | 'gate';
  readonly res: Res | null;
  readonly slots: number;
  /** Position in a 1280x720 viewBox. */
  readonly x: number;
  readonly y: number;
}

export const CLUSTERS = 6;
const CX = 640;
const CY = 360;

// [resource, building slots] for each cluster's three planets.
const PLANETS: readonly (readonly (readonly [Res, number])[])[] = [
  [['alloy', 2], ['ember', 1], ['arms', 1]],
  [['relic', 1], ['mind', 2], ['alloy', 1]],
  [['ember', 1], ['arms', 1], ['relic', 2]],
  [['mind', 2], ['alloy', 1], ['ember', 1]],
  [['arms', 1], ['relic', 2], ['mind', 1]],
  [['alloy', 1], ['ember', 1], ['arms', 2]],
];

const STRETCH = 1.55;
const polar = (radius: number, deg: number) => ({
  x: Math.round(CX + STRETCH * radius * Math.cos((deg * Math.PI) / 180)),
  y: Math.round(CY + radius * Math.sin((deg * Math.PI) / 180)),
});

export const planetId = (cluster: number, i: number): string => `c${cluster}p${i}`;
export const gateId = (cluster: number): string => `c${cluster}g`;

export const SYSTEMS: readonly SysDef[] = Array.from({ length: CLUSTERS }, (_, k) => {
  const angle = -90 + 60 * k;
  const gate: SysDef = { id: gateId(k), cluster: k, kind: 'gate', res: null, slots: 0, ...polar(105, angle) };
  const planets = (PLANETS[k] ?? []).map(([res, slots], i): SysDef => ({
    id: planetId(k, i), cluster: k, kind: 'planet', res, slots,
    ...polar(i === 1 ? 285 : 232, angle + (i - 1) * 19),
  }));
  return [gate, ...planets];
}).flat();

export const SYS_BY_ID: Readonly<Record<string, SysDef>> = Object.fromEntries(SYSTEMS.map((s) => [s.id, s]));

const edges: [string, string][] = [];
for (let k = 0; k < CLUSTERS; k += 1) {
  const g = gateId(k);
  for (let i = 0; i < 3; i += 1) edges.push([g, planetId(k, i)]);
  edges.push([planetId(k, 0), planetId(k, 1)], [planetId(k, 1), planetId(k, 2)], [planetId(k, 0), planetId(k, 2)]);
  edges.push([g, gateId((k + 1) % CLUSTERS)]);
}
export const EDGES: readonly (readonly [string, string])[] = edges;

export const ADJ: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  SYSTEMS.map((s) => [s.id, edges.flatMap(([a, b]) => [a === s.id ? b : null, b === s.id ? a : null].filter((x): x is string => x !== null))]),
);
