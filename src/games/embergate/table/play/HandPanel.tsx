import { useState } from 'react';
import { Button, Pressable, Select } from '@/ui';
import type { AmbId } from '../../constants';
import { t } from '../../messages';
import type { ActionCard, EmbergateMoves, EmbergateView, Mode } from '../../types';
import { suitIcon } from '../../assets';
import { DeclareExtras, NO_EXTRAS, type Extras } from './DeclareExtras';
import { canMulligan, canPassInitiative, canSeizeNow, declarable, modesFor, pipsOf } from './playChoices';
import { SpareTokens } from './SpareTokens';

interface HandPanelProps {
  readonly G: EmbergateView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: EmbergateMoves;
}

const label = (c: ActionCard): string => t('card', { suit: t(`suit.${c.suit}`), rank: c.rank });

export const HandPanel = ({ G, me, names, moves }: HandPanelProps) => {
  const [sel, setSel] = useState<number | null>(null);
  const [declare, setDeclare] = useState<AmbId | ''>('');
  const [seize, setSeize] = useState(false);
  const [extra, setExtra] = useState(0);
  const [more, setMore] = useState<Extras>(NO_EXTRAS);

  const myTurn = G.phase === 'play' && G.actor === me;
  const card = sel === null ? undefined : G.myHand[sel];
  const modes = card && myTurn ? modesFor(G, card) : [];
  const picksFor = (m: Mode): AmbId[] => (card ? declarable(G, me, card, m) : []);
  const picks = modes.flatMap(picksFor);
  const others = G.myHand.map((c, i) => ({ c, i })).filter(({ i }) => i !== sel);
  const extraIdx = others.some((o) => o.i === extra) ? extra : (others[0]?.i ?? 0);
  const canPass = canPassInitiative(G, me);
  const canSwap = canMulligan(G, me);
  const canSeize = canSeizeNow(G, me);

  const play = (mode: Mode) => {
    if (sel === null) return;
    const declaring = declare !== '' && picksFor(mode).includes(declare);
    moves.playCard(sel, mode, {
      ...(seize && canSeize ? { seize: extraIdx } : {}),
      ...(declaring ? { declare, ...(more.give ? { give: more.give } : {}), ...(more.gain ? { gain: more.gain } : {}), ...(more.peek ? { peek: more.peek } : {}), ...(more.influence.length > 0 ? { influence: more.influence } : {}) } : {}),
    });
    setSel(null);
    setDeclare('');
    setSeize(false);
    setMore(NO_EXTRAS);
  };

  if (G.myHand.length === 0) return null;

  return (
    <section className="tb-panel eg-hand-panel" aria-label={t('hand')} data-tour="hand">
      <h3>{t('hand')}</h3>
      <ul className="eg-hand" data-hint="hand">
        {G.myHand.map((c, i) => (
          <li key={`${c.suit}${c.rank}`}>
            <Pressable className={`eg-card eg-suit-${c.suit}`} aria-pressed={sel === i} onClick={() => setSel(sel === i ? null : i)}>
              <img className="eg-suit-icon" src={suitIcon(c.suit)} alt="" />
              <strong className="eg-rank">{c.rank}</strong>
              <span className="eg-suitname">{t(`suit.${c.suit}`)}</span>
              <span className="eg-pips" role="img" aria-label={t('pips', { n: pipsOf(c) })}>{'●'.repeat(pipsOf(c))}</span>
            </Pressable>
          </li>
        ))}
      </ul>
      {(canPass || canSwap) && (
        <div className="eg-row">
          {canPass && <Button size="sm" data-hint="pass" onClick={() => moves.pass()}>{t('pass')}</Button>}
          {canSwap && <Button size="sm" data-hint="mulligan" onClick={() => moves.mulligan()}>{t('mulligan')}</Button>}
        </div>
      )}
      <div className="eg-form eg-form-slot">
        {card && modes.length > 0 && (
          <>
          {picks.length > 0 && (
            <label>{t('declare')}{' '}
              <Select value={declare} onChange={(e) => setDeclare(e.target.value as AmbId | '')}>
                <option value="">{t('declareNone')}</option>
                {[...new Set(picks)].map((a) => <option key={a} value={a}>{t(`amb.${a}`)}</option>)}
              </Select>
            </label>
          )}
          {declare !== '' && <DeclareExtras G={G} me={me} names={names} value={more} onChange={setMore} />}
          {declare !== '' && more.gain && <SpareTokens G={G} me={me} gains={1} moves={moves} />}
          {canSeize && (
            <label className="eg-check">
              <input type="checkbox" checked={seize} onChange={(e) => setSeize(e.target.checked)} /> {t('seize')}
            </label>
          )}
          {canSeize && seize && (
            <label>{t('seizeWith')}{' '}
              <Select value={extraIdx} onChange={(e) => setExtra(Number(e.target.value))}>
                {others.map(({ c, i }) => <option key={i} value={i}>{label(c)}</option>)}
              </Select>
            </label>
          )}
          <div className="eg-row">
            {modes.map((m) => (
              <Button key={m} variant="primary" size="sm" data-hint="mode" title={t(`mode.${m}.hint`)} onClick={() => play(m)}>{t(`mode.${m}`)}</Button>
            ))}
          </div>
          </>
        )}
      </div>
    </section>
  );
};
