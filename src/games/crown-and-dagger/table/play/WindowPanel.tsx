import { Button } from '@/ui';
import { ACTIONS, type Role } from '../../constants';
import { nameOf, t } from '../../messages';
import type { CrownMoves, Stage } from '../../types';

type Windowed = Extract<Stage, { kind: 'challengeAction' | 'block' | 'challengeBlock' }>;

interface WindowPanelProps {
  readonly stage: Windowed;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: CrownMoves;
}

/** One line saying what is being claimed, shown to everyone. */
const claimLine = (s: Windowed, names: Readonly<Record<string, string>>): string => {
  const name = (id: string) => names[id] ?? id;
  const action = nameOf('act', s.action);
  if (s.kind === 'challengeBlock') return t('cb.claim', { name: name(s.blocker), role: nameOf('role', s.claim), action });
  const claim = ACTIONS[s.action].claim;
  if (s.kind === 'block' || claim === null) {
    return s.target === null
      ? t('win.general', { name: name(s.actor), action })
      : t('win.generalTarget', { name: name(s.actor), action, target: name(s.target) });
  }
  return s.target === null
    ? t('win.claim', { name: name(s.actor), role: nameOf('role', claim), action })
    : t('win.claimTarget', { name: name(s.actor), role: nameOf('role', claim), action, target: name(s.target) });
};

export const WindowPanel = ({ stage, me, names, moves }: WindowPanelProps) => {
  const mine = stage.pending.includes(me);
  const waiting = stage.pending.filter((id) => id !== me).map((id) => names[id] ?? id).join(', ');
  const blockRoles = ACTIONS[stage.action].blockedBy as readonly Role[];

  return (
    <section className={`cd-banner ${mine ? 'cd-banner-me' : ''}`}>
      <h2>{claimLine(stage, names)}</h2>
      {mine && stage.kind !== 'block' && (
        <>
          <p>{stage.kind === 'challengeBlock' ? t('cb.hint') : t('win.challengeHint')}</p>
          <div className="cd-row">
            <Button variant="primary" className="cd-btn-crimson" data-hint="answer" onClick={() => moves.challenge()}>{t('win.challenge')}</Button>
            <Button data-hint="answer" onClick={() => moves.pass()}>{t('win.pass')}</Button>
          </div>
        </>
      )}
      {mine && stage.kind === 'block' && (
        <>
          <p>{t('block.hint', { action: nameOf('act', stage.action) })}</p>
          <div className="cd-row">
            {blockRoles.map((r) => (
              <Button key={r} variant="primary" data-hint="answer" onClick={() => moves.block(r)}>{t('block.with', { role: nameOf('role', r) })}</Button>
            ))}
            <Button data-hint="answer" onClick={() => moves.pass()}>{t('block.pass')}</Button>
          </div>
        </>
      )}
      {waiting !== '' && <p className="tb-muted">{t('win.waiting', { names: waiting })}</p>}
    </section>
  );
};
