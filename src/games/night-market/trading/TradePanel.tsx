import { t } from '../messages';
import type { NightMarketState } from '../types';
import { emptyBundle, emptyDraft, type TradeDraft } from './draftLogic';
import { OfferSide } from './OfferSide';
import { Button, Select } from '@/ui';

interface TradePanelProps {
  readonly G: NightMarketState;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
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
      <label className="nm-offer-to">
        {t('to')}{' '}
        <Select value={draft.to ?? ''}
          onChange={(e) => onChange({ ...draft, to: e.target.value || null, get: emptyBundle() })}>
          <option value="">{t('choosePlayer')}</option>
          {Object.keys(G.players).filter((id) => id !== me && !G.left.includes(id)).map((id) => (
            <option key={id} value={id}>{names[id] ?? id}</option>
          ))}
        </Select>
      </label>

      {draft.to === null || !theirs ? (
        <p className="nm-muted">{t('chooseFirst')}</p>
      ) : (
        <>
          <OfferSide tone="give" title={t('giveTitle')} bundle={draft.give} hand={mine.vendors} maxCoins={mine.coins}
            onChange={(give) => onChange({ ...draft, give })} />
          <OfferSide tone="get" title={t('getTitle', { name: names[draft.to] ?? draft.to })} bundle={draft.get}
            hand={theirs.vendors} maxCoins={theirs.coins} onChange={(get) => onChange({ ...draft, get })} />
          <div className="nm-actions">
            <Button variant="primary" onClick={onSend}>{t('sendOffer')}</Button>
            <Button onClick={() => onChange(emptyDraft())}>{t('clearOffer')}</Button>
          </div>
        </>
      )}
    </section>
  );
};
