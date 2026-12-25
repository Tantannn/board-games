import { useState } from 'react';
import { byCallOrder, type RoleId } from '../../constants';
import { roleBackSprite } from '../../assets';
import { t } from '../../messages';
import type { StarholdMoves, StarholdView } from '../../types';
import { RoleCard } from '../cards/RoleCard';
import { Button } from '@/ui';

interface DraftPanelProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: StarholdMoves;
}

// Click a role to mark it (click again to unmark); nothing happens until Confirm.
const RolePicker = ({ pool, onConfirm }: { readonly pool: readonly RoleId[]; readonly onConfirm: (r: RoleId) => void }) => {
  const [picked, setPicked] = useState<RoleId | null>(null);

  return (
    <>
      <ul className="sh-roles" data-hint="role">
        {[...pool].sort(byCallOrder).map((r) => (
          <li key={r}><RoleCard id={r} selected={picked === r} onClick={() => setPicked(picked === r ? null : r)} /></li>
        ))}
      </ul>
      <div className="sh-confirm">
        <Button size="lg" variant="primary" data-hint="roleOk" disabled={picked === null} onClick={() => picked !== null && onConfirm(picked)}>{t('confirm')}</Button>
        <span className="sh-muted">{picked === null ? t('confirmPick') : t(`role.${picked}`)}</span>
      </div>
    </>
  );
};

const roleList = (roles: readonly RoleId[]): string => roles.map((r) => t(`role.${r}`)).join(', ') || t('none');

// Sim-Chamber: choose the role to give (2-3 players hold two), then the opponent. Which of theirs you get is a blind draw.
const TheaterChoices = ({ G, me, names, moves }: DraftPanelProps) => {
  const [give, setGive] = useState<RoleId | null>(null);

  const mine = give ?? G.myRoles[0] ?? null;
  const swap = (id: string) => moves.theaterSwap(id, mine, Math.floor(Math.random() * G.myRoles.length));

  return (
    <>
      <p>{t('theater.text')}</p>
      <p>{t('theater.give')}</p>
      <div className="sh-row">
        {G.myRoles.map((r) => (
          <Button key={r} variant={mine === r ? 'primary' : 'secondary'} aria-pressed={mine === r} onClick={() => setGive(r)}>{t(`role.${r}`)}</Button>
        ))}
      </div>
      <div className="sh-row">
        {Object.keys(G.players).filter((id) => id !== me && !G.left.includes(id)).map((id) => (
          <Button key={id} data-hint="theater" onClick={() => swap(id)}>{t('theater.swap', { name: names[id] ?? id })}</Button>
        ))}
        <Button data-hint="theater" onClick={() => moves.theaterSwap(null, null, 0)}>{t('theater.pass')}</Button>
      </div>
    </>
  );
};

export const DraftPanel = ({ G, me, names, moves }: DraftPanelProps) => {
  if (G.stage.kind === 'draft') {
    const { steps, step, pool, poolSize, up } = G.stage;
    const current = steps[step];
    const picker = current?.player ?? '';
    const burning = current?.kind === 'burn';
    const choose = (r: RoleId) => (burning ? moves.burnRole(r) : moves.pickRole(r));
    return (
      <section className="sh-panel sh-active">
        <h3>{t('draft.title')}</h3>
        <p className="sh-muted">{t('draft.up', { list: roleList(up) })}</p>
        {picker === me ? (
          <>
            <p>{t(burning ? 'draft.burn' : 'draft.pick')}</p>
            <RolePicker key={`${step}-${burning}`} pool={pool} onConfirm={choose} />
          </>
        ) : (
          <>
            <p>{t(burning ? 'draft.waitBurn' : 'draft.wait', { name: names[picker] ?? picker, left: poolSize })}</p>
            <div className="sh-pool-backs" aria-hidden="true">
              {Array.from({ length: poolSize }, (_, i) => <img key={i} src={roleBackSprite()} alt="" />)}
            </div>
          </>
        )}
        {G.myRoles.length > 0 && <p>{t('draft.mine', { list: roleList(G.myRoles) })}</p>}
      </section>
    );
  }
  if (G.stage.kind === 'theater') {
    const first = G.stage.queue[0] ?? '';
    return (
      <section className="sh-panel sh-active">
        <h3>{t('theater.title')}</h3>
        {first === me ? (
          <TheaterChoices G={G} me={me} names={names} moves={moves} />
        ) : (
          <p>{t('theater.wait', { name: names[first] ?? first })}</p>
        )}
      </section>
    );
  }
  return null;
};
