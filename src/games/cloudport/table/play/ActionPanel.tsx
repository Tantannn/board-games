import { GATE } from '../../constants';
import { t } from '../../messages';
import { mustPlace, openSlot } from '../../rules/placeLogic';
import type { CloudportMoves, CloudportView, Stage } from '../../types';
import { AuctionForm, BuyForm, LoadForm } from './AdmiralForms';
import { NavigateForm } from './NavigateForm';
import { Button, ConfirmBar, useMark } from '@/ui';

interface Option { readonly key: string; readonly label: string; readonly run: () => void }

/** Several one-click choices become mark-then-Confirm: click marks, click again unmarks. */
const Choices = ({ options }: { readonly options: readonly Option[] }) => {
  const { mark, toggle, clear } = useMark<string>();

  const chosen = options.find((o) => o.key === mark);
  return (
    <div className="tb-row">
      {options.map((o) => (
        <Button key={o.key} data-hint="choice" variant={mark === o.key ? 'primary' : 'secondary'} aria-pressed={mark === o.key} onClick={() => toggle(o.key)}>{o.label}</Button>
      ))}
      {chosen && (
        <ConfirmBar text={chosen.label} confirmLabel={t('markConfirm')} cancelLabel={t('markCancel')}
          onConfirm={() => { chosen.run(); clear(); }} onCancel={clear} />
      )}
    </div>
  );
};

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
            <Button data-hint="skip" onClick={() => moves.skipPlace()}>{t('skipPlace')}</Button>
          )}
        </>
      );
    case 'roll':
      return (
        <>
          <h3>{t('rollTitle')}</h3>
          <Button variant="primary" size="lg" data-hint="roll" onClick={() => moves.roll()}>{t('roll')}</Button>
        </>
      );
    case 'board':
      return (
        <>
          <h3>{t('boardTitle')}</h3>
          <Choices key="board" options={[
            ...G.ships.flatMap((ship, i) => (ship.space === GATE && openSlot(ship) !== null
              ? [{ key: `ship${i}`, label: t(`cargo.${ship.cargo}`), run: () => moves.boardShip(i) }]
              : [])),
            { key: 'stay', label: t('stay'), run: () => moves.boardShip(null) },
          ]} />
        </>
      );
    case 'navigate':
      return <NavigateForm key={stage.queue[0]} G={G} stage={stage} moves={moves} />;
    case 'plunder':
      return (
        <>
          <h3>{t('plunderTitle')}</h3>
          <Choices key="plunder" options={G.ships.flatMap((ship, i) => (ship.status === 'sailing' && ship.space === GATE
            ? [
              { key: `${i}dock`, label: t('toDock', { cargo: t(`cargo.${ship.cargo}`) }), run: () => moves.plunder(i, 'dock') },
              { key: `${i}hangar`, label: t('toHangar', { cargo: t(`cargo.${ship.cargo}`) }), run: () => moves.plunder(i, 'hangar') },
            ]
            : []))} />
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
    <section data-tour="actions" className={`tb-panel ${mine ? 'tb-active' : ''}`}>
      {stage.kind === 'auction' && <AuctionForm G={G} me={me} moves={moves} stage={stage} names={names} />}
      {stage.kind !== 'auction' && mine && <MyAction {...props} stage={stage} />}
      {!mine && <p className="tb-muted">{t('waiting', { name: names[stage.actor] ?? stage.actor })}</p>}
    </section>
  );
};
