import type { ReactNode } from 'react';
import { Button } from '@/ui';
import { t } from '../../messages';
import type { LightMoves, LightView, PublicStage } from '../../types';
import { StageClock } from '../status/StageClock';
import { toAction, type Picks } from './pickLogic';

interface ActionPanelProps {
  readonly G: LightView;
  readonly me: string | null;
  readonly names: Readonly<Record<string, string>>;
  readonly picks: Picks;
  readonly moves: LightMoves;
  /** Called after a choice was sent, to clear the marks. */
  readonly onDone: () => void;
}

interface Prompt { readonly title: string; readonly hint: string; readonly mine: boolean; readonly controls?: ReactNode }

type StageOf<K extends PublicStage['kind']> = Extract<PublicStage, { kind: K }>;

const readyPrompt = (s: StageOf<'peek' | 'day'>, { G, me, moves }: ActionPanelProps): Prompt => {
  const isReady = me !== null && s.ready.includes(me);
  const count = t('readyCount', { n: s.ready.length, total: G.order.length });
  return {
    title: t(`${s.kind}.title`),
    hint: `${t(`${s.kind}.hint`)} ${count}`,
    mine: me !== null && s.kind === 'peek' && !isReady,
    controls: me !== null && (
      <Button data-hint="send" variant={isReady ? 'secondary' : 'primary'} aria-pressed={isReady} onClick={() => moves.setReady(!isReady)}>
        {isReady ? t('unready') : t(`${s.kind}.ready`)}
      </Button>
    ),
  };
};

const nightPrompt = (s: StageOf<'night'>, { picks, moves, onDone }: ActionPanelProps): Prompt => {
  const role = s.steps[s.step];
  const title = role === undefined ? '' : t('night.title', { role: t(`role.${role}`) });
  if (s.power === null) return { title, hint: t('night.wait'), mine: false };
  const action = toAction(s.power, picks);
  const send = () => {
    if (action === null) return;
    moves.act(action);
    onDone();
  };
  return {
    title,
    hint: t(`power.${s.power}`),
    mine: true,
    controls: <Button variant="primary" data-hint="send" disabled={action === null} onClick={send}>{t(`do.${s.power}`)}</Button>,
  };
};

const votePrompt = (s: StageOf<'vote'>, { G, me, names, picks, moves, onDone }: ActionPanelProps): Prompt => {
  const [target] = picks.players;
  const count = t('vote.count', { n: s.voted.length, total: G.order.length });
  const mine = s.myVote === null ? t('vote.hint') : t('vote.sent', { name: names[s.myVote] ?? s.myVote });
  const send = () => {
    if (target === undefined) return;
    moves.vote(target);
    onDone();
  };
  return {
    title: t('vote.title'),
    hint: me === null ? count : `${mine} ${count}`,
    mine: me !== null && s.myVote === null,
    controls: me !== null && (
      <Button variant="primary" data-hint="send" disabled={target === undefined} onClick={send}>
        {target === undefined ? t('vote.pick') : t('vote.confirm', { name: names[target] ?? target })}
      </Button>
    ),
  };
};

const overPrompt = (s: StageOf<'over'>, { me, names }: ActionPanelProps): Prompt => {
  const { teams, winners, drowned } = s.outcome;
  const list = (ids: readonly string[]): string => ids.map((id) => names[id] ?? id).join(', ');
  return {
    title: teams.length === 0 ? t('log.noWinner') : teams.map((team) => t(`win.${team}`)).join(' '),
    hint: [
      drowned.length === 0 ? t('log.nobody') : t('over.drowned', { names: list(drowned) }),
      winners.length === 0 ? '' : t('over.winners', { names: list(winners) }),
    ].join(' '),
    mine: me !== null && winners.includes(me),
  };
};

const promptFor = (props: ActionPanelProps): Prompt => {
  const s = props.G.stage;
  switch (s.kind) {
    case 'peek':
    case 'day': return readyPrompt(s, props);
    case 'night': return nightPrompt(s, props);
    case 'vote': return votePrompt(s, props);
    case 'over': return overPrompt(s, props);
  }
};

export const ActionPanel = (props: ActionPanelProps) => {
  const { G, me, moves } = props;

  const { title, hint, mine, controls } = promptFor(props);
  const endsAt = 'endsAt' in G.stage ? G.stage.endsAt : null;

  return (
    <section className={`fl-banner ${mine ? 'fl-banner-me' : ''}`} data-tour="actions">
      {endsAt !== null && <StageClock endsAt={endsAt} onTimeUp={me === null ? null : moves.timeUp} />}
      <div aria-live="polite">
        <h2>{title}</h2>
        <p>{hint}</p>
      </div>
      {controls}
    </section>
  );
};
