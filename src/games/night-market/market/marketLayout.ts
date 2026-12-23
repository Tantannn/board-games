import { MARKET_MAP } from '../constants';

export interface MarketLayout {
  readonly cols: number;
  readonly rows: number;
  /** Map cell (row-major) → stall index, or null for alley / empty lot. */
  readonly cells: readonly (number | null)[];
  /** Stall index → [row, col] on the map. */
  readonly posOf: readonly (readonly [number, number])[];
  /** Stall index → block letter. */
  readonly blockOf: readonly string[];
  /** Stall index → orthogonal neighbours in the same block. */
  readonly neighbours: readonly (readonly number[])[];
}

const ALLEY = '.';

// Stalls are numbered block by block (blocks in reading order of first cell).
export const parseLayout = (map: readonly string[]): MarketLayout => {
  const rows = map.length;
  const cols = Math.max(0, ...map.map((r) => r.length));
  const at = (r: number, c: number): string => map[r]?.[c] ?? ALLEY;
  const coords = Array.from({ length: rows * cols }, (_, k) => [Math.floor(k / cols), k % cols] as const);

  const blocks = [...new Set(coords.map(([r, c]) => at(r, c)).filter((ch) => ch !== ALLEY))];
  const cells: (number | null)[] = Array<number | null>(rows * cols).fill(null);
  const blockOf: string[] = [];
  const posOf: (readonly [number, number])[] = [];
  for (const b of blocks) {
    coords.forEach(([r, c], k) => {
      if (at(r, c) !== b) return;
      cells[k] = blockOf.length;
      blockOf.push(b);
      posOf.push([r, c]);
    });
  }

  const neighbours: number[][] = blockOf.map(() => []);
  coords.forEach(([r, c], k) => {
    const self = cells[k];
    if (self === null || self === undefined) return;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || at(nr, nc) !== at(r, c)) continue;
      const other = cells[nr * cols + nc];
      if (other !== null && other !== undefined) neighbours[self]?.push(other);
    }
  });

  return { cols, rows, cells, posOf, blockOf, neighbours };
};

export const MARKET = parseLayout(MARKET_MAP);
