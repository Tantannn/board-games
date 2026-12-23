export interface BidPreview {
  readonly cashAfter: number;
  /** Lot value if the Conclave ended now, minus the price. */
  readonly net: number;
}

/** What winning a lot at `amount` does to my Sovereigns, judged by today's values. */
export const previewBid = (cash: number, amount: number, lotValue: number): BidPreview => ({
  cashAfter: cash - amount,
  net: lotValue - amount,
});
