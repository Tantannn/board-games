import type { SeatStatus } from '@/lib';
import { AvatarZoom, EmoteBubble, Pressable, SeatTag, type AvatarId } from '@/ui';
import { t } from '../../messages';
import { countVotes } from '../../rules/outcomeLogic';
import type { LightView, PublicStage } from '../../types';
import { RoleCard } from '../cards/RoleCard';

interface SeatsPanelProps {
  readonly G: LightView;
  readonly me: string | null;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
  readonly marked: readonly string[];
  readonly onPick: ((id: string) => void) | null;
}

/** Players who already answered the current question (ready / voted). */
const answered = (s: PublicStage): readonly string[] => {
  if (s.kind === 'peek' || s.kind === 'day') return s.ready;
  return s.kind === 'vote' ? s.voted : [];
};

/** After the game: what the player started as, whom they voted for, and how many votes they got. */
const Aftermath = ({ G, id, names }: Pick<SeatsPanelProps, 'G' | 'names'> & { readonly id: string }) => {
  const { reveal, stage } = G;
  const started = reveal?.dealt[id];
  if (stage.kind !== 'over' || !reveal || !started) return null;
  const target = stage.votes[id];
  return (
    <div className="fl-after">
      {reveal.cards[id] === 'echo' && <small>{t('echoIs', { role: t(`role.${reveal.echoRole ?? 'islander'}`) })}</small>}
      <small>{t('startedAs', { role: t(`role.${started}`) })}</small>
      <small>{target === undefined ? t('noVote') : t('votedFor', { name: names[target] ?? target })}</small>
      <small>{t('votesGot', { n: countVotes(stage.votes)[id] ?? 0 })}</small>
    </div>
  );
};

export const SeatsPanel = ({ G, me, names, avatars, status, marked, onPick }: SeatsPanelProps) => {
  const done = answered(G.stage);
  const outcome = G.stage.kind === 'over' ? G.stage.outcome : null;

  return (
    <ul className="fl-seats" aria-label={t('players')} data-tour="players">
      {G.order.map((id) => {
        const name = names[id] ?? id;
        const card = <RoleCard role={G.reveal?.cards[id] ?? null} />;
        const drowned = outcome?.drowned.includes(id) ?? false;
        const won = outcome?.winners.includes(id) ?? false;
        return (
          <li key={id} className={`fl-seat ${drowned ? 'fl-seat-drowned' : ''} ${won ? 'fl-seat-won' : ''}`}>
            <div className="fl-seat-head">
              <AvatarZoom id={avatars[id] ?? 'propeller'} name={name} labels={{ enlarge: t('enlargePawn'), close: t('close') }} />
              <strong>{name}{id === me ? ` ${t('you')}` : ''}</strong>
              <EmoteBubble seat={id} />
              <SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} />
            </div>
            {onPick !== null && id !== me
              ? (
                <Pressable className="fl-slot fl-hit" data-hint="card" aria-pressed={marked.includes(id)} aria-label={t('pickPlayer', { name })} onClick={() => onPick(id)}>
                  {card}
                </Pressable>
              )
              : <div className="fl-slot">{card}</div>}
            {done.includes(id) && <small className="fl-tag">✓ {t('answered')}</small>}
            {drowned && <small className="fl-tag fl-tag-bad">🌊 {t('drowned')}</small>}
            {won && <small className="fl-tag fl-tag-good">★ {t('winner')}</small>}
            <Aftermath G={G} id={id} names={names} />
          </li>
        );
      })}
    </ul>
  );
};
