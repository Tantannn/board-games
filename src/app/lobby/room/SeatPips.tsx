/** One bar per seat; the first `filled` are lit. */
export const SeatPips = ({ filled, total }: { readonly filled: number; readonly total: number }) => (
  <div className="rm-pips" aria-hidden="true">
    {Array.from({ length: total }, (_, i) => <span key={i} className={i < filled ? 'rm-pip rm-pip-on' : 'rm-pip'} />)}
  </div>
);
