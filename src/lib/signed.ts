/** "+3", "0", "-2": explicit plus sign for gains. */
export const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));
