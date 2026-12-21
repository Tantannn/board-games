export const clampStep = (n: number, min: number, max: number): number =>
  Number.isFinite(n) ? Math.min(Math.max(min, Math.round(n)), Math.max(min, max)) : min;
