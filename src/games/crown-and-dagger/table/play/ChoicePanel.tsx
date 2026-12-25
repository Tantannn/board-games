import { useState } from 'react';
import { Button, ConfirmBar, useMark } from '@/ui';
import { aliveCount } from '../../rules/ruleLogic';
import { nameOf, t } from '../../messages';
import type { CrownMoves, CrownView, Stage } from '../../types';
import { RoleCard } from '../cards/RoleCard';

interface ChoiceProps {
  readonly G: CrownView;
  readonly me: string;
  readonly moves: CrownMoves;
}

export const LosePanel = ({ G, me, moves }: ChoiceProps) => {
  const { mark, toggle, clear } = useMark<number>();

  const noble = G.nobles[me];
  if (!noble) return null;
  return (
    <section className="cd-banner cd-banner-me">
      <h2>{t('lose.title')}</h2>
      <p>{t('lose.hint')}</p>
      <div className="cd-hand" data-hint="card">
        {noble.cards.map((c, i) => (c.revealed
          ? <RoleCard key={i} role={c.role} revealed />
          : <RoleCard key={i} role={c.role} selected={mark === i} onClick={() => toggle(i)} />))}
      </div>
      {mark !== null && (
        <ConfirmBar text={nameOf('role', noble.cards[mark]?.role ?? 'duke')} confirmLabel={t('markConfirm')} cancelLabel={t('markCancel')}
          onConfirm={() => { moves.lose(mark); clear(); }} onCancel={clear} />
      )}
    </section>
  );
};

export const ExchangePanel = ({ G, me, moves, stage }: ChoiceProps & { readonly stage: Extract<Stage, { kind: 'exchange' }> }) => {
  const [picked, setPicked] = useState<number[]>([]);

  const noble = G.nobles[me];
  if (!noble) return null;
  const keep = aliveCount(noble);
  const pool = [...noble.cards.filter((c) => !c.revealed).map((c) => c.role), ...stage.drawn];
  const toggle = (i: number) => setPicked((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  return (
    <section className="cd-banner cd-banner-me">
      <h2>{t('ex.title')}</h2>
      <p>{t('ex.hint', { n: keep })}</p>
      <div className="cd-hand" data-hint="card">
        {pool.map((role, i) => (
          <RoleCard key={i} role={role} selected={picked.includes(i)} onClick={() => toggle(i)} />
        ))}
      </div>
      <Button variant="primary" data-hint="keep" disabled={picked.length !== keep} onClick={() => { moves.exchange(picked); setPicked([]); }}>
        {t('ex.confirm')}
      </Button>
    </section>
  );
};
