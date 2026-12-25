import { ROLE, SECTOR_BY_ID } from '../../constants';
import { t } from '../../messages';
import { buildClosed, buildCost, hasSector, isFreeBuild } from '../../sectors/sectorLogic';
import type { BuildPayment, StarholdMoves, StarholdView } from '../../types';
import { sectorText } from '../cards/sectorText';
import { previewBuild } from '../../scoring/liveScoreLogic';
import { Button } from '@/ui';

interface BuildPanelProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly selected: readonly number[];
  readonly moves: StarholdMoves;
  readonly onSpent: () => void;
}

const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`);

type Why = 'pick' | 'wait' | 'gather' | 'limit' | 'afford' | 'ok' | 'noBuild' | 'rankEight' | 'hijacked';

// Always visible: shows what the selected card costs and why it can or cannot be built right now.
export const BuildPanel = ({ G, me, selected, moves, onSpent }: BuildPanelProps) => {
  const player = G.players[me];
  const stage = G.stage;
  const turn = stage.kind === 'turn' && stage.actor === me ? stage.turn : null;
  const index = selected[0];
  const card = index === undefined ? undefined : G.hand[index];
  if (!player) return null;

  const cost = card === undefined ? 0 : buildCost(card, player.station);
  const extra = selected.slice(1);
  const coveCards = card === 'smugglersCove' ? extra : [];
  const toPay = Math.max(0, cost - coveCards.length);
  const freeBuild = card !== undefined && turn !== null && isFreeBuild(card, turn);
  const closed = stage.kind === 'turn' && turn !== null && buildClosed(stage.call, turn);

  const reason = (): Why => {
    if (turn?.gatherOnly) return 'hijacked';
    if (card === undefined) return 'pick';
    if (turn === null) return 'wait';
    if (stage.kind === 'turn' && stage.call === ROLE.starScout) return 'noBuild';
    if (!turn.gathered) return 'gather';
    if (closed) return 'rankEight';
    if (turn.built >= turn.buildLimit && !freeBuild) return 'limit';
    return player.credits < toPay ? 'afford' : 'ok';
  };
  const why = reason();
  const preview = card === undefined ? null : previewBuild(G, me, card, toPay);
  const act = (payment: BuildPayment) => {
    if (index === undefined) return;
    moves.build(index, payment);
    onSpent();
  };
  const open = turn !== null && turn.gathered && !turn.gatherOnly && !closed && card !== undefined && (turn.built < turn.buildLimit || freeBuild);

  return (
    <section className={`sh-panel ${turn ? 'sh-active' : ''}`}>
      <h3>
        {t('build.title')}
        {turn && <span className="sh-muted"> {t('buildLimit', { built: turn.built, limit: turn.buildLimit })}</span>}
      </h3>
      {card !== undefined && (
        <div className="sh-build-preview">
          <p className="sh-build-name"><strong>{t(`sector.${card}`)}</strong> <span className="sh-muted">{t(`type.${SECTOR_BY_ID[card].type}`)}</span></p>
          <p>{t('build.cost', { cost: toPay, credits: player.credits })}</p>
          {sectorText(card) !== '' && <p className="sh-build-text">{sectorText(card)}</p>}
        </div>
      )}
      {preview && <p className="sh-preview">{t('build.preview', { points: signed(preview.points), credits: signed(preview.credits), left: preview.sectorsToGoal })}</p>}
      <p className="sh-muted">{t(`build.${why}`)}</p>
      {card === 'smugglersCove' && <p className="sh-muted">{t('build.cove')}</p>}
      <div className="sh-row">
        <Button variant="primary" data-hint="build" disabled={!open || player.credits < toPay}
          onClick={() => act({ kind: 'pay', cards: coveCards })}>
          {t('build')}{card !== undefined && ` (${toPay})`}
        </Button>
        {hasSector(player.station, 'naniteScaffold') && (
          <Button disabled={!open} onClick={() => act({ kind: 'scaffold' })}>{t('buildScaffold')}</Button>
        )}
        {card === 'cryoCrypt' && player.station.map((s, i) => (
          <Button key={`${s}-${i}`} size="sm" disabled={!open}
            onClick={() => act({ kind: 'sacrifice', sector: i })}>
            {t('buildCrypt', { sector: t(`sector.${s}`) })}
          </Button>
        ))}
      </div>
      {turn && !turn.gatherOnly && (
        <div className="sh-endturn">
          <Button variant="primary" size="lg" data-hint="endTurn" disabled={!turn.gathered || G.tribute !== null || turn.pending.length > 0}
            onClick={() => moves.endTurn()}>{t('endTurn')}</Button>
        </div>
      )}
      {card !== undefined && SECTOR_BY_ID[card].cost !== cost && (
        <p className="sh-muted">{t('build.discount')}</p>
      )}
    </section>
  );
};
