import { RANK_EIGHT, ROLE, type RoleId } from '../../constants';
import { t } from '../../messages';
import { destroyCost, isMarked } from '../../sectors/sectorLogic';
import type { StarholdMoves, StarholdView, TurnState } from '../../types';
import { exchangeCost } from '../../moves/expansionMoves';
import { Button } from '@/ui';

interface SectorActionsProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly turn: { readonly call: RoleId; readonly turn: TurnState };
  readonly player: string;
  readonly index: number;
  /** Own sectors picked for Envoy / Holo-Designer. */
  readonly stationPick: readonly number[];
  readonly onPick: (index: number) => void;
  readonly moves: StarholdMoves;
}

// Buttons under a sector tile for abilities that target sectors.
export const SectorActions = ({ G, me, turn, player, index, stationPick, onPick, moves }: SectorActionsProps) => {
  const station = G.players[player]?.station ?? [];
  const mine = G.players[me]?.station ?? [];
  const marks = G.players[player]?.marks ?? [];
  const myMarks = G.players[me]?.marks ?? [];
  const sector = station[index];
  if (!sector) return null;
  const ability = !turn.turn.used.includes('ability');
  const own = player === me;
  const name = t(`sector.${sector}`);
  const warmonger = turn.call === ROLE.warmonger && ability && turn.turn.gathered;
  const cannon = mine.includes('orbitalCannon') && sector !== 'orbitalCannon';
  const envoy = turn.call === ROLE.envoy && ability && turn.turn.gathered;
  const holo = turn.call === ROLE.holoDesigner && ability && own;
  const picked = stationPick.includes(index);
  const give = stationPick[0];
  const giveSector = give === undefined ? undefined : mine[give];

  return (
    <>
      {warmonger && (
        <Button size="sm" onClick={() => moves.destroy(player, index)}>
          {t('destroy', { sector: name, cost: destroyCost(station, index, marks) })}
        </Button>
      )}
      {cannon && <Button size="sm" onClick={() => moves.fireCannon(player, index)}>{t('fireCannon', { sector: name })}</Button>}
      {(holo || (envoy && own)) && (
        <Button size="sm" variant={picked ? 'primary' : 'secondary'} onClick={() => onPick(index)}>
          {envoy ? t('envoyGive') : t('holoMark')}
        </Button>
      )}
      {envoy && !own && give !== undefined && giveSector !== undefined && (
        <Button size="sm" onClick={() => moves.exchange(give, player, index)}>
          {t('envoySwap', { cost: exchangeCost(giveSector, sector, station, isMarked(mine, give, myMarks), isMarked(station, index, marks)) })}
        </Button>
      )}
    </>
  );
};

export const isTargeting = (call: RoleId): boolean =>
  call === ROLE.holoDesigner || (RANK_EIGHT as readonly number[]).includes(call);
