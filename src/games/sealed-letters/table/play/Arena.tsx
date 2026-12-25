import type { ReactNode } from 'react';
import { Button } from '@/ui';
import { nameOf, t } from '../../messages';
import type { SealedMoves, SealedView } from '../../types';
import { LetterCard } from '../cards/LetterCard';
import { Chronicle } from '../status/Chronicle';

interface ArenaProps {
  readonly G: SealedView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: SealedMoves;
  /** The play bar, shown under the turn ribbon. */
  readonly children?: ReactNode;
}

const Banner = ({ G, me, names, moves }: Omit<ArenaProps, 'children'>) => {
  const s = G.stage;
  const name = (id: string) => names[id] ?? id;
  if (s.kind === 'roundOver' || (s.kind === 'over' && G.summary !== null)) {
    const sum = G.summary;
    if (sum === null) return null;
    return (
      <section className="sl-banner sl-banner-me">
        <h2>{t('ro.title', { n: sum.round })}</h2>
        <p>{t('ro.winners', { names: sum.winners.map(name).join(', ') })} · {t(sum.reason === 'lastStanding' ? 'ro.last' : 'ro.showdown')}</p>
        {Object.entries(sum.hands).map(([id, c]) => <p key={id} className="tb-muted">{t('ro.hand', { name: name(id), card: nameOf('card', c) })}</p>)}
        {sum.spyBonus !== null && <p>{t('ro.spy', { name: name(sum.spyBonus) })}</p>}
        {s.kind === 'roundOver' && G.seats[me] !== undefined && <Button variant="primary" data-hint="nextRound" onClick={() => moves.nextRound()}>{t('ro.next')}</Button>}
      </section>
    );
  }
  const actor = s.kind === 'turn' || s.kind === 'chancellor' ? s.actor : null;
  return (
    <>
      {actor !== null
        ? (
          <div className={`sl-ribbon ${actor === me ? 'sl-ribbon-me' : ''}`} role="status" aria-live="polite">
            <span className="sl-pulse" aria-hidden="true" />
            <span>{actor === me ? t('turn.mine') : t('turn.wait', { name: name(actor) })}</span>
          </div>
        )
        : <p className="sl-ribbon">{t('spectating')}</p>}
      {G.myPeeks.map((p) => (
        <p key={p.target} className="sl-peek">👁 {t('peek.seen', { name: name(p.target), card: nameOf('card', p.card) })}</p>
      ))}
    </>
  );
};

export const Arena = (props: ArenaProps) => {
  const { G, children } = props;

  return (
    <section className="sl-arena">
      <div data-tour="status" className="sl-round">
        <span>{t('round', { n: G.round })}</span><span className="sl-dot">✦</span><span>{t('goal', { n: G.goal })}</span>
      </div>
      <div data-tour="board" className="sl-arena-row">
        <div className="sl-zone">
          <span className="sl-label">{t('deckLeft')}</span>
          <div className="sl-deck" title={t('deckCount', { n: G.deckSize })}>
            <span className="sl-deck-layer" /><span className="sl-deck-layer" /><span className="sl-deck-layer sl-deck-top">✉</span>
            <b className="sl-deck-count">{G.deckSize}</b>
          </div>
        </div>
        <Chronicle log={G.log} names={props.names} />
        {G.faceUp.length > 0 && (
          <div className="sl-zone">
            <span className="sl-label">{t('faceUpTitle')}</span>
            <div className="sl-pile">{G.faceUp.map((c, i) => <LetterCard key={i} mini card={c} edition={G.edition} />)}</div>
          </div>
        )}
      </div>
      <Banner {...props} />
      <div data-tour="actions" className="sl-slot">{children}</div>
    </section>
  );
};
