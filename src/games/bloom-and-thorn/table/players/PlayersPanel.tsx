import type { CSSProperties } from 'react';
import type { SeatStatus } from '@/lib';
import { AvatarZoom, ConfirmBar, EmoteBubble, SeatTag, useMark, type AvatarId } from '@/ui';
import { gardenerArt, matArt } from '../../assets';
import { canFlip, topDownIndex } from '../../rules/ruleLogic';
import { t } from '../../messages';
import type { BloomMoves, BloomView } from '../../types';
import { DiscChip } from '../discs/DiscChip';

interface PlayersPanelProps {
  readonly G: BloomView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
  readonly actor: string | null;
  readonly moves: BloomMoves;
}

const Portrait = ({ seat, avatar, name }: { readonly seat: number; readonly avatar: AvatarId; readonly name: string }) => {
  const art = gardenerArt(seat);
  if (!art) return <AvatarZoom id={avatar} name={name} labels={{ enlarge: t('enlargePawn'), close: t('close') }} />;
  return <img className="bt-portrait" src={art} alt="" draggable={false} />;
};

/** The mat shows its flower side once the owner has won a challenge. */
const matStyle = (won: boolean): { style?: CSSProperties } => {
  const art = matArt(won);
  return art ? { style: { backgroundImage: `url(${art})` } } : {};
};

export const PlayersPanel = ({ G, me, names, avatars, status, actor, moves }: PlayersPanelProps) => {
  const { mark, toggle, clear } = useMark<string>();

  const stage = G.stage;
  const flipping = stage.kind === 'flip' && stage.challenger === me ? stage.challenger : null;

  return (
    <>
    {flipping !== null && mark !== null && (
      <ConfirmBar text={t('flipTop', { name: names[mark] ?? mark })} confirmLabel={t('markConfirm')} cancelLabel={t('markCancel')}
        onConfirm={() => { moves.flip(mark); clear(); }} onCancel={clear} />
    )}
    <ul className="bt-mats" aria-label={t('players')} data-tour="players">
      {G.order.map((id) => {
        const g = G.gardeners[id];
        if (!g) return null;
        const top = topDownIndex(g);
        const bidder = stage.kind === 'bidding' && stage.bidder === id;
        const lead = stage.kind === 'flip' && stage.challenger === id;
        const canPick = flipping !== null && canFlip(G, flipping, id);
        const cls = ['bt-mat', actor === id ? 'bt-mat-on' : '', g.out ? 'bt-mat-out' : '', g.passed ? 'bt-mat-passed' : ''];
        return (
          <li key={id} className={cls.join(' ')}>
            <div className="bt-mat-head">
              <strong className="bt-mat-name">
                <Portrait seat={G.order.indexOf(id)} avatar={avatars[id] ?? 'propeller'} name={names[id] ?? id} />
                {' '}{names[id] ?? id}{id === me ? ` ${t('you')}` : ''}
                <EmoteBubble seat={id} />
                <SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} />
              </strong>
              <span className="bt-pips" aria-label={t('points', { n: g.points })}>{g.points > 0 ? '🌼' : '○'}</span>
            </div>
            <div className="bt-stack" data-hint={canPick ? 'flip' : undefined} aria-label={t('stackOf', { name: names[id] ?? id })} {...matStyle(g.points > 0)}>
              {g.stack.map((d, i) => {
                const flippable = canPick && i === top;
                return (
                  <DiscChip key={i} kind={d.kind} up={d.up} mine={id === me}
                    label={flippable ? t('flipTop', { name: names[id] ?? id }) : undefined}
                    marked={flippable && mark === id}
                    {...(flippable ? { onClick: () => toggle(id) } : {})} />
                );
              })}
              {g.stack.length === 0 && <span className="bt-empty">{t('emptyMat')}</span>}
            </div>
            <div className="bt-mat-foot">
              <small>{t('inHand', { n: g.handCount })}</small>
              {g.out && <small className="bt-tag">{t('out')}</small>}
              {g.passed && !g.out && <small className="bt-tag">{t('passed')}</small>}
              {bidder && <small className="bt-tag bt-tag-hot">{t('highBid', { n: stage.bid })}</small>}
              {lead && <small className="bt-tag bt-tag-hot">{t('challenger')}</small>}
            </div>
          </li>
        );
      })}
    </ul>
    </>
  );
};
