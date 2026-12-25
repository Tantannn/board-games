import { useState } from 'react';
import { Button, Pressable } from '@/ui';
import { ACTION_IDS, ACTIONS, FORCED_USURP_AT, type ActionId } from '../../constants';
import { t, nameOf } from '../../messages';
import { legalDeclare, othersAlive } from '../../rules/ruleLogic';
import type { CrownMoves, CrownView } from '../../types';

interface DeclarePanelProps {
  readonly G: CrownView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: CrownMoves;
}

type Badge = 'safe' | 'bluff' | 'true';

export const DeclarePanel = ({ G, me, names, moves }: DeclarePanelProps) => {
  const [aiming, setAiming] = useState<ActionId | null>(null);

  const noble = G.nobles[me];
  if (!noble) return null;
  const targets = othersAlive(G, me);
  const forced = noble.coins >= FORCED_USURP_AT;

  const badgeOf = (a: ActionId): Badge => {
    const claim = ACTIONS[a].claim;
    if (claim === null) return 'safe';
    return noble.cards.some((c) => !c.revealed && c.role === claim) ? 'true' : 'bluff';
  };
  const playable = (a: ActionId): boolean => (ACTIONS[a].needsTarget
    ? targets.some((x) => legalDeclare(G, me, a, x))
    : legalDeclare(G, me, a, null));

  const choose = (a: ActionId) => {
    if (!ACTIONS[a].needsTarget) return moves.declare(a);
    return setAiming(a);
  };

  return (
    <div>
      <h4 className="cd-eyebrow">{t('prompt.decrees')}{forced && <span className="cd-badge cd-badge-forced">{t('prompt.declare.forced')}</span>}</h4>
      <div className="cd-tiles">
        {ACTION_IDS.map((a) => {
          const badge = badgeOf(a);
          return (
            <Pressable key={a} className={`cd-tile ${aiming === a ? 'cd-tile-on' : ''}`} data-hint="decree" disabled={!playable(a)} onClick={() => choose(a)}>
              <span className="cd-tile-top">
                <strong>{nameOf('act', a)}</strong>
                <span className={`cd-badge cd-badge-${badge}`}>{t(`badge.${badge}`)}</span>
              </span>
              <small>{t(`act.${a}.desc`)}</small>
            </Pressable>
          );
        })}
      </div>
      {aiming !== null && (
        <div className="cd-targets" role="group" aria-label={t('prompt.target', { action: nameOf('act', aiming) })}>
          <strong>{t('prompt.target', { action: nameOf('act', aiming) })}</strong>
          {targets.filter((x) => legalDeclare(G, me, aiming, x)).map((x) => (
            <Button key={x} variant="primary" size="sm" data-hint="target" onClick={() => { moves.declare(aiming, x); setAiming(null); }}>
              {names[x] ?? x}
            </Button>
          ))}
          <Button size="sm" onClick={() => setAiming(null)}>{t('prompt.cancel')}</Button>
        </div>
      )}
    </div>
  );
};
