/** Seats clockwise, starting at `first`. */
export const clockwise = (seats: readonly string[], first: string): string[] => {
  const i = Math.max(0, seats.indexOf(first));
  return [...seats.slice(i), ...seats.slice(0, i)];
};

/** Seats to the left of `from`, ending with `from` itself. */
export const leftOf = (seats: readonly string[], from: string): string[] => {
  const [first, ...rest] = clockwise(seats, from);
  return first === undefined ? [] : [...rest, first];
};

/** Highest sealed bid; ties go to the Auctioneer, then clockwise from them. */
export const sealedWinner = (
  bids: Readonly<Record<string, number>>, seats: readonly string[], seller: string,
): { player: string; amount: number } =>
  clockwise(seats, seller).reduce(
    (best, player) => ((bids[player] ?? 0) > best.amount ? { player, amount: bids[player] ?? 0 } : best),
    { player: seller, amount: bids[seller] ?? 0 },
  );
