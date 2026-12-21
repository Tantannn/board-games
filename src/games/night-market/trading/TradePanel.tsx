import { VendorChips } from '../VendorChips';
import { addVendor, removeVendorAt, type TradeDraft } from './draftLogic';
import type { NightMarketState } from '../types';

interface TradePanelProps {
  readonly G: NightMarketState;
  readonly me: string;
  readonly names: Record<string, string>;
  readonly draft: TradeDraft;
  readonly onChange: (d: TradeDraft) => void;
  readonly onSend: () => void;
}

export const TradePanel = ({ G, me, names, draft, onChange, onSend }: TradePanelProps) => {
  const mine = G.players[me];
  const theirs = draft.to === null ? undefined : G.players[draft.to];

  if (!mine) return null;

  return (
    <section className="nm-panel">
      <h3>New offer</h3>
      <label>
        To{' '}
        <select
          value={draft.to ?? ''}
          onChange={(e) => onChange({ ...draft, to: e.target.value || null, get: { ...draft.get, stalls: [] } })}
        >
          <option value="">choose player</option>
          {Object.keys(G.players).filter((id) => id !== me).map((id) => (
            <option key={id} value={id}>{names[id]}</option>
          ))}
        </select>
      </label>
      <p className="nm-muted">Click your empty stalls to give, theirs to ask for.</p>

      <h4>You give: stalls {draft.give.stalls.map((s) => s + 1).join(', ') || '-'}</h4>
      <VendorChips vendors={draft.give.vendors} onPick={(at) => onChange({ ...draft, give: removeVendorAt(draft.give, at) })} />
      <p className="nm-muted">Add from your hand:</p>
      <VendorChips vendors={mine.vendors} onPick={(at) => {
        const v = mine.vendors[at];
        if (v) onChange({ ...draft, give: addVendor(draft.give, v) });
      }} />
      <label>Coins <input type="number" min={0} max={mine.coins} step={100} value={draft.give.coins}
        onChange={(e) => onChange({ ...draft, give: { ...draft.give, coins: Number(e.target.value) } })} /></label>

      {theirs && (
        <>
          <h4>You get: stalls {draft.get.stalls.map((s) => s + 1).join(', ') || '-'}</h4>
          <VendorChips vendors={draft.get.vendors} onPick={(at) => onChange({ ...draft, get: removeVendorAt(draft.get, at) })} />
          <p className="nm-muted">Ask from their hand:</p>
          <VendorChips vendors={theirs.vendors} onPick={(at) => {
            const v = theirs.vendors[at];
            if (v) onChange({ ...draft, get: addVendor(draft.get, v) });
          }} />
          <label>Coins <input type="number" min={0} max={theirs.coins} step={100} value={draft.get.coins}
            onChange={(e) => onChange({ ...draft, get: { ...draft.get, coins: Number(e.target.value) } })} /></label>
        </>
      )}
      <button type="button" className="nm-primary" disabled={draft.to === null} onClick={onSend}>Send offer</button>
    </section>
  );
};
