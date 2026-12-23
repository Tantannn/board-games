import { GATE } from '../../constants';
import { t } from '../../messages';
import { mustPlace, openSlot } from '../../rules/placeLogic';
import type { CloudportMoves, CloudportView, Stage } from '../../types';
import { AuctionForm, BuyForm, LoadForm } from './AdmiralForms';
import { NavigateForm } from './NavigateForm';
import { Button } from '@/ui';

interface ActionPanelProps {
  readonly G: CloudportView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: CloudportMoves;
  /** Cash in hand while the viewer is placing an Agent, else null. */
  readonly cash: number | null;
}

type ActiveStage = Exclude<Stage, { kind: 'over' | 'auction' }>;

const MyAction = ({ G, me, moves, cash, stage }: ActionPanelProps & { readonly stage: ActiveStage }) => {
  switch (stage.kind) {
    case 'pay':
      return (
        <>
          <h3>{t('payTitle', { n: stage.price })}</h3>
          <p className="tb-muted">{t('payHint')}</p>
        </>
      );
    case 'buy':
      return <BuyForm G={G} me={me} moves={moves} />;
    case 'load':
      return <LoadForm moves={moves} />;
    case 'place':
      return (
        <>
          <h3>{t('placeTitle')}</h3>
          <p className="tb-muted">{t('placeHint')}</p>
          {cash !== null && !mustPlace(G.ships, G.spots, cash) && (
            <Button onClick={() => moves.skipPlace()}>{t('skipPlace')}</Button>
          )}
        </>
      );
    case 'roll':
      return (
        <>
          <h3>{t('rollTitle')}</h3>
          <Button variant="primary" size="lg" onClick={() => moves.roll()}>{t('roll')}</Button>
        </>
      );
    case 'board':
      return (
        <>
          <h3>{t('boardTitle')}</h3>
          <div className="tb-row">
            {G.ships.map((ship, i) => ship.space === GATE && openSlot(ship) !== null && (
              <Button key={ship.cargo} variant="primary" onClick={() => moves.boardShip(i)}>{t(`cargo.${ship.cargo}`)}</Button>
            ))}
            <Button onClick={() => moves.boardShip(null)}>{t('stay')}</Button>
          </div>
        </>
      );
    case 'navigate':
      return <NavigateForm key={stage.queue[0]} G={G} stage={stage} moves={moves} />;
    case 'plunder':
      return (
        <>
          <h3>{t('plunderTitle')}</h3>
          {G.ships.map((ship, i) => ship.status === 'sailing' && ship.space === GATE && (
            <div key={ship.cargo} className="tb-row">
              <Button onClick={() => moves.plunder(i, 'dock')}>{t('toDock', { cargo: t(`cargo.${ship.cargo}`) })}</Button>
              <Button onClick={() => moves.plunder(i, 'hangar')}>{t('toHangar', { cargo: t(`cargo.${ship.cargo}`) })}</Button>
            </div>
          ))}
        </>
      );
  }
};

export const ActionPanel = (props: ActionPanelProps) => {
  const { G, me, names, moves } = props;

  const { stage } = G;

  if (stage.kind === 'over') return null;

  const mine = stage.actor === me;

  return (
    <section className={`tb-panel ${mine ? 'tb-active' : ''}`}>
      {stage.kind === 'auction' && <AuctionForm G={G} me={me} moves={moves} stage={stage} names={names} />}
      {stage.kind !== 'auction' && mine && <MyAction {...props} stage={stage} />}
      {!mine && <p className="tb-muted">{t('waiting', { name: names[stage.actor] ?? stage.actor })}</p>}
    </section>
  );
};
