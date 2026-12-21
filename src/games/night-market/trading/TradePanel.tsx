import { VendorChips } from '../VendorChips';
import { addVendor, removeVendorAt, type TradeDraft } from './draftLogic';
import { t } from '../messages';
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
      <h3>{t('newOffer')}</h3>
      <label>
        {t('to')}{' '}
        <select
          value={draft.to ?? ''}
          onChange={(e) => onChange({ ...draft, to: e.target.value || null, get: { ...draft.get, stalls: [] } })}
        >
          <option value="">{t('choosePlayer')}</option>
          {Object.keys(G.players).filter((id) => id !== me).map((id) => (
            <option key={id} value={id}>{names[id]}</option>
          ))}
        </select>
      </label>
      <p className="nm-muted">{t('offerHint')}</p>

      <h4>{t('youGive', { stalls: draft.give.stalls.map((s) => s + 1).join(', ') || '-' })}</h4>
      <VendorChips vendors={draft.give.vendors} onPick={(at) => onChange({ ...draft, give: removeVendorAt(draft.give, at) })} />
      <p className="nm-muted">{t('addFromHand')}</p>
      <VendorChips vendors={mine.vendors} onPick={(at) => {
        const v = mine.vendors[at];
        if (v) onChange({ ...draft, give: addVendor(draft.give, v) });
      }} />
      <label>{t('coins')} <input type="number" min={0} max={mine.coins} step={100} value={draft.give.coins}
        onChange={(e) => onChange({ ...draft, give: { ...draft.give, coins: Number(e.target.value) } })} /></label>

      {theirs && (
        <>
          <h4>{t('youGet', { stalls: draft.get.stalls.map((s) => s + 1).join(', ') || '-' })}</h4>
          <VendorChips vendors={draft.get.vendors} onPick={(at) => onChange({ ...draft, get: removeVendorAt(draft.get, at) })} />
          <p className="nm-muted">{t('askFromHand')}</p>
          <VendorChips vendors={theirs.vendors} onPick={(at) => {
            const v = theirs.vendors[at];
            if (v) onChange({ ...draft, get: addVendor(draft.get, v) });
          }} />
          <label>{t('coins')} <input type="number" min={0} max={theirs.coins} step={100} value={draft.get.coins}
            onChange={(e) => onChange({ ...draft, get: { ...draft.get, coins: Number(e.target.value) } })} /></label>
        </>
      )}
      <button type="button" className="nm-primary" disabled={draft.to === null} onClick={onSend}>{t('sendOffer')}</button>
    </section>
  );
};
