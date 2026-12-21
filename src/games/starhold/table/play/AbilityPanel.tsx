import { useState } from 'react';
import { byCallOrder, ROLE, slotOf, type RoleId } from '../../constants';
import { t } from '../../messages';
import type { StarholdMoves, StarholdView, TurnState } from '../../types';
import { useInspect } from '../cards/inspect';
import { ROLE_ICON } from '../cards/roleIcons';
import { SectorCard } from '../cards/SectorCard';
import { Button, Pressable } from '@/ui';

interface AbilityPanelProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly call: RoleId;
  readonly turn: TurnState;
  readonly names: Readonly<Record<string, string>>;
  readonly selected: readonly number[];
  /** Own station sectors picked for Holo-Designer / Envoy. */
  readonly stationPick: readonly number[];
  readonly moves: StarholdMoves;
  readonly onDone: () => void;
}

/** Roles whose ability has controls in this panel (the Warmonger's live on the sector tiles). */
const ABILITY_ROLES: readonly RoleId[] = [
  ROLE.eliminator, ROLE.hacker, ROLE.dataBroker, ROLE.warmonger, ROLE.neuralHijacker, ROLE.corporateSpy,
  ROLE.galacticCeo, ROLE.aiOverseer, ROLE.envoy, ROLE.holoDesigner,
];
export const hasAbilityControls = (call: RoleId): boolean => ABILITY_ROLES.includes(call);

type Pick = { kind: 'role'; role: RoleId } | { kind: 'player'; id: string } | { kind: 'card'; index: number };

// Roles that name another role: Eliminator, Hacker, Neural Hijacker.
const roleTargets = (G: StarholdView, call: RoleId): { label: 'eliminate' | 'hack' | 'hijackPick'; roles: RoleId[] } | null => {
  const later = G.roleDeck.filter((r) => slotOf(r) > slotOf(call)).sort(byCallOrder);
  if (call === ROLE.eliminator) return { label: 'eliminate', roles: later };
  if (call === ROLE.hacker) return { label: 'hack', roles: later.filter((r) => r !== G.eliminated) };
  if (call === ROLE.neuralHijacker) return { label: 'hijackPick', roles: later };
  return null;
};

const ConfirmButton = ({ target, onConfirm }: { target: string | null; onConfirm: () => void }) => (
  <div className="sh-confirm">
    <Button size="lg" variant="primary" disabled={target === null} onClick={onConfirm}>{t('confirm')}</Button>
    <span className="sh-muted">{target ?? t('confirmPick')}</span>
  </div>
);

const PlayerChoices = (props: {
  ids: readonly string[]; names: Readonly<Record<string, string>>; chosen: string | null; onPick: (id: string) => void;
}) => (
  <div className="sh-row">
    {props.ids.map((id) => (
      <Button key={id} size="lg" variant={props.chosen === id ? 'primary' : 'secondary'} onClick={() => props.onPick(id)}>
        {props.names[id] ?? id}
      </Button>
    ))}
  </div>
);

// Abilities that choose something first (role, player, card) and only run on Confirm.
export const AbilityPanel = ({ G, me, call, turn, names, selected, stationPick, moves, onDone }: AbilityPanelProps) => {
  const inspect = useInspect();

  const [pick, setPick] = useState<Pick | null>(null);

  const others = Object.keys(G.players).filter((id) => id !== me && !G.left.includes(id));
  const targets = roleTargets(G, call);
  const chosenPlayer = pick?.kind === 'player' ? pick.id : null;
  const confirmed = (run: () => void) => () => { run(); setPick(null); };

  if (turn.used.includes('ability')) {
    const mark = G.myHack ?? G.myHijack;
    return mark !== null ? <p className="sh-muted">{t('myHack', { n: slotOf(mark) })}</p> : null;
  }

  if (targets) {
    const chosen = pick?.kind === 'role' ? pick.role : null;
    const run = () => {
      if (chosen === null) return;
      if (call === ROLE.eliminator) moves.eliminate(chosen);
      else if (call === ROLE.hacker) moves.hack(chosen);
      else moves.hijack(chosen);
    };
    return (
      <div>
        <p>{t(targets.label)}</p>
        <ul className="sh-roles">
          {targets.roles.map((r) => (
            <li key={r} className="sh-card-wrap">
              <Pressable className={`sh-role ${chosen === r ? 'sh-role-on' : ''}`} aria-pressed={chosen === r}
                onClick={() => setPick({ kind: 'role', role: r })}>
                <span className="sh-role-num">{slotOf(r)}</span>
                <span className="sh-role-name">{ROLE_ICON[r]} {t(`role.${r}`)}</span>
                <span className="sh-role-text">{t(`role.${r}.text`)}</span>
              </Pressable>
              <Pressable className="sh-zoom" aria-label={t('zoom', { name: t(`role.${r}`) })} onClick={() => inspect({ kind: 'role', id: r })}>🔍</Pressable>
            </li>
          ))}
        </ul>
        <ConfirmButton target={chosen === null ? null : t(`role.${chosen}`)} onConfirm={confirmed(run)} />
      </div>
    );
  }

  if (call === ROLE.dataBroker) {
    return (
      <div>
        <p>{t('brokerSwap')}</p>
        <PlayerChoices ids={others} names={names} chosen={chosenPlayer} onPick={(id) => setPick({ kind: 'player', id })} />
        <ConfirmButton target={chosenPlayer === null ? null : (names[chosenPlayer] ?? chosenPlayer)}
          onConfirm={confirmed(() => chosenPlayer !== null && moves.brokerSwap(chosenPlayer))} />
        <p className="sh-muted">{t('brokerOr')}</p>
        <Button size="lg" disabled={selected.length === 0} onClick={() => { moves.brokerRedraw([...selected]); onDone(); }}>
          {t('brokerRedraw')}
        </Button>
      </div>
    );
  }

  if (call === ROLE.corporateSpy) {
    if (turn.spyTarget === null) {
      return (
        <div>
          <p>{t('spyPick')}</p>
          <PlayerChoices ids={others} names={names} chosen={chosenPlayer} onPick={(id) => setPick({ kind: 'player', id })} />
          <ConfirmButton target={chosenPlayer === null ? null : (names[chosenPlayer] ?? chosenPlayer)}
            onConfirm={confirmed(() => chosenPlayer !== null && moves.spyLook(chosenPlayer))} />
        </div>
      );
    }
    const card = pick?.kind === 'card' ? pick.index : null;
    const cardId = card === null ? undefined : G.peek[card];
    return (
      <div>
        <p>{t('spyTake')}</p>
        <div className="sh-cards">
          {G.peek.map((c, i) => <SectorCard key={`${c}-${i}`} id={c} selected={card === i} onClick={() => setPick({ kind: 'card', index: i })} />)}
        </div>
        <ConfirmButton target={cardId === undefined ? null : t(`sector.${cardId}`)}
          onConfirm={confirmed(() => card !== null && moves.spyTake(card))} />
      </div>
    );
  }

  if (call === ROLE.galacticCeo) {
    return (
      <div>
        <p>{t('ceoPick')}</p>
        <PlayerChoices ids={others} names={names} chosen={chosenPlayer} onPick={(id) => setPick({ kind: 'player', id })} />
        <ConfirmButton target={chosenPlayer === null ? null : (names[chosenPlayer] ?? chosenPlayer)}
          onConfirm={confirmed(() => chosenPlayer !== null && moves.assignChip(chosenPlayer))} />
      </div>
    );
  }
  if (call === ROLE.aiOverseer) return <ConfirmButton target={t('overseerTax')} onConfirm={() => moves.overseerTax()} />;
  if (call === ROLE.envoy) return <p className="sh-muted">{t('envoyHint')}</p>;
  if (call === ROLE.warmonger) return <p className="sh-muted">{t('warHint')}</p>;
  if (call === ROLE.holoDesigner) {
    return (
      <div>
        <p className="sh-muted">{t('holoHint')}</p>
        <Button size="lg" variant="primary" disabled={stationPick.length === 0}
          onClick={() => { moves.holoUpgrade([...stationPick]); onDone(); }}>
          {t('holoConfirm', { n: stationPick.length })}
        </Button>
      </div>
    );
  }
  return null;
};
