import { byCallOrder, slotOf, type RoleId } from '../../constants';
import { t } from '../../messages';
import type { StarholdMoves, StarholdView } from '../../types';
import { useInspect } from '../cards/inspect';
import { Button, Pressable } from '@/ui';

interface DraftPanelProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: StarholdMoves;
}

const roleList = (roles: readonly RoleId[]): string => roles.map((r) => t(`role.${r}`)).join(', ') || t('none');

export const DraftPanel = ({ G, me, names, moves }: DraftPanelProps) => {
  const inspect = useInspect();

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
            <ul className="sh-roles">
              {[...pool].sort(byCallOrder).map((r) => (
                <li key={r} className="sh-card-wrap">
                  <Pressable className="sh-role" onClick={() => choose(r)}>
                    <span className="sh-role-num">{slotOf(r)}</span>
                    <span className="sh-role-name">{t(`role.${r}`)}</span>
                    <span className="sh-role-text">{t(`role.${r}.text`)}</span>
                  </Pressable>
                  <Pressable className="sh-zoom" aria-label={t('zoom', { name: t(`role.${r}`) })} onClick={() => inspect({ kind: 'role', id: r })}>🔍</Pressable>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>{t(burning ? 'draft.waitBurn' : 'draft.wait', { name: names[picker] ?? picker, left: poolSize })}</p>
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
          <>
            <p>{t('theater.text')}</p>
            <p>{t('draft.mine', { list: roleList(G.myRoles) })}</p>
            <div className="sh-row">
              {Object.keys(G.players).filter((id) => id !== me && !G.left.includes(id)).map((id) => (
                <Button key={id} onClick={() => moves.theaterSwap(id, G.myRoles.length === 1 ? null : (G.myRoles[0] ?? null), 0)}>
                  {t('theater.swap', { name: names[id] ?? id })}
                </Button>
              ))}
              <Button onClick={() => moves.theaterSwap(null, null, 0)}>{t('theater.pass')}</Button>
            </div>
          </>
        ) : (
          <p>{t('theater.wait', { name: names[first] ?? first })}</p>
        )}
      </section>
    );
  }
  return null;
};
