import { t } from '../messages';
import type { NightMarketView } from '../types';
import { emptyBundle, emptyDraft, OPEN, type TradeDraft } from './draftLogic';
import { OfferSide } from './offers/OfferSide';
import { Button, Select } from '@/ui';

interface TradePanelProps {
  readonly G: NightMarketView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly draft: TradeDraft;
  readonly onChange: (d: TradeDraft) => void;
  readonly onSend: () => void;
}

export const TradePanel = ({ G, me, names, draft, onChange, onSend }: TradePanelProps) => {
  const mine = G.players[me];
  const open = draft.to === OPEN;
  const theirs = draft.to === null || open ? undefined : G.players[draft.to];

  if (!mine) return null;

  return (
    <section className="nm-panel">
      <h3>{t('newOffer')}</h3>
      <label className="nm-offer-to">
        {t('to')}{' '}
        <Select data-hint="offerTo" value={draft.to ?? ''}
          onChange={(e) => onChange({ ...draft, to: e.target.value || null, get: emptyBundle() })}>
          <option value="">{t('choosePlayer')}</option>
          <option value={OPEN}>{t('everyone')}</option>
          {Object.keys(G.players).filter((id) => id !== me && !G.left.includes(id)).map((id) => (
            <option key={id} value={id}>{names[id] ?? id}</option>
          ))}
        </Select>
      </label>

      {draft.to === null || (!theirs && !open) ? (
        <p className="nm-muted">{t('chooseFirst')}</p>
      ) : (
        <>
          <OfferSide tone="give" title={t('giveTitle')} bundle={draft.give} hand={mine.vendors} maxCoins={mine.coins ?? undefined}
            onChange={(give) => onChange({ ...draft, give })} />
          <OfferSide tone="get" title={open ? t('getTitleOpen') : t('getTitle', { name: names[draft.to] ?? draft.to })} bundle={draft.get}
            hand={theirs?.vendors ?? []} maxCoins={undefined} onChange={(get) => onChange({ ...draft, get })} />
          <div className="nm-actions">
            <Button variant="primary" data-hint="send" onClick={onSend}>{t('sendOffer')}</Button>
            <Button onClick={() => onChange(emptyDraft())}>{t('clearOffer')}</Button>
          </div>
        </>
      )}
    </section>
  );
};
