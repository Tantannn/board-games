import { useState } from 'react';
import { GATHER_CREDITS, GATHER_SCAN, INCOME_TYPE, MINE_BONUS, ROLE, SCANNER_SCAN, slotOf, type RoleId, type SectorId } from '../../constants';
import { t } from '../../messages';
import { hasSector, incomeCount } from '../../sectors/sectorLogic';
import type { StarholdMoves, StarholdView, TurnState } from '../../types';
import { AbilityPanel, hasAbilityControls } from './AbilityPanel';
import { ROLE_ICON } from '../cards/roleIcons';
import { SectorCard } from '../cards/SectorCard';
import { Button } from '@/ui';

interface TurnPanelProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly call: RoleId;
  readonly turn: TurnState;
  readonly names: Readonly<Record<string, string>>;
  readonly selected: readonly number[];
  readonly stationPick: readonly number[];
  readonly moves: StarholdMoves;
  readonly onSpent: () => void;
}

// Click a card to mark it (click again to unmark); Confirm keeps it.
const KeepOne = ({ pending, onKeep }: { readonly pending: readonly SectorId[]; readonly onKeep: (i: number) => void }) => {
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <>
      <div className="sh-cards" data-hint="scan">
        {pending.map((c, i) => <SectorCard key={`${c}-${i}`} id={c} selected={picked === i} onClick={() => setPicked(picked === i ? null : i)} />)}
      </div>
      <div className="sh-confirm">
        <Button size="lg" variant="primary" data-hint="keep" disabled={picked === null} onClick={() => picked !== null && onKeep(picked)}>{t('confirm')}</Button>
      </div>
    </>
  );
};

// The acting player's controls, in the order of a turn: gather, construct, ability.
export const TurnPanel = ({ G, me, call, turn, names, selected, stationPick, moves, onSpent }: TurnPanelProps) => {
  const player = G.players[me];
  if (!player) return null;
  const station = player.station;
  const incomeType = call in INCOME_TYPE ? INCOME_TYPE[call as keyof typeof INCOME_TYPE] : null;
  const card = selected[0];
  const hijack = [...G.log].reverse().find((e) => e.kind === 'hijacked');
  const hijacker = hijack?.kind === 'hijacked' ? (names[hijack.by] ?? hijack.by) : '';

  if (turn.pending.length > 0) {
    return (
      <section className="sh-panel sh-active">
        <p>{t('keepOne')}</p>
        <KeepOne pending={turn.pending} onKeep={(i) => moves.keepCard(i)} />
      </section>
    );
  }

  return (
    <section className="sh-panel sh-active">
      <header className="sh-turnhead">
        <span className="sh-turnhead-icon" aria-hidden="true">{ROLE_ICON[call]}</span>
        <div>
          <p className="sh-turnhead-kicker">{t('yourTurnKicker', { n: slotOf(call) })}</p>
          <h3>{t(`role.${call}`)}</h3>
        </div>
      </header>
      <p className="sh-turnhead-text">
        {turn.gatherOnly ? t('gatherOnly', { name: hijacker }) : t(`role.${call}.text`)}
      </p>
      {G.tribute !== null && <p className="sh-muted">{t('tributeWait', { name: names[G.tribute.payer] ?? G.tribute.payer })}</p>}

      <h4 className="sh-step">{t('step.gather')}</h4>
      <div className="sh-row">
        <Button variant="primary" size="lg" data-hint="gather" disabled={turn.gathered} onClick={() => moves.gather('credits')}>
          {t('gatherCredits', { n: GATHER_CREDITS + (hasSector(station, 'asteroidMine') ? MINE_BONUS : 0) })}
        </Button>
        <Button variant="primary" size="lg" data-hint="gather" disabled={turn.gathered} onClick={() => moves.gather('cards')}>
          {t('gatherCards', {
            n: hasSector(station, 'deepSpaceScanner') ? SCANNER_SCAN : GATHER_SCAN,
            keep: hasSector(station, 'dataArchive') ? 'all' : 1,
          })}
        </Button>
        {incomeType !== null && !turn.gatherOnly && (
          <Button size="lg" disabled={turn.used.includes('income')} onClick={() => moves.collectIncome()}>
            {t('collectIncome', { type: t(`type.${incomeType}`) })} (+{incomeCount(station, incomeType)})
          </Button>
        )}
      </div>

      {call === ROLE.starScout && !turn.gatherOnly && (
        <>
          <h4 className="sh-step">{t('step.ability')}</h4>
          <div className="sh-row">
            <Button size="lg" data-hint="ability" disabled={!turn.gathered || turn.used.includes('ability')} onClick={() => moves.scout('credits')}>{t('scoutCredits')}</Button>
            <Button size="lg" data-hint="ability" disabled={!turn.gathered || turn.used.includes('ability')} onClick={() => moves.scout('cards')}>{t('scoutCards')}</Button>
          </div>
        </>
      )}
      {hasAbilityControls(call) && !turn.gatherOnly && (
        <>
          <h4 className="sh-step">{t('step.ability')}</h4>
          <div className="sh-ability" data-hint="ability">
            <AbilityPanel G={G} me={me} call={call} turn={turn} names={names} selected={selected} stationPick={stationPick} moves={moves} onDone={onSpent} />
          </div>
        </>
      )}
      {!turn.gatherOnly && <div className="sh-row">
        {hasSector(station, 'matterConverter') && (
          <Button size="sm" disabled={turn.used.includes('matterConverter') || card === undefined}
            onClick={() => { if (card !== undefined) moves.matterConvert(card); onSpent(); }}>{t('matterConvert')}</Button>
        )}
        {hasSector(station, 'xenoVault') && (
          <Button size="sm" disabled={turn.used.includes('xenoVault') || card === undefined}
            onClick={() => { if (card !== undefined) moves.tuck(card); onSpent(); }}>{t('tuck')}</Button>
        )}
        {hasSector(station, 'nanoFabricator') && (
          <Button size="sm" disabled={turn.used.includes('nanoFabricator') || player.credits < 2}
            onClick={() => moves.fabricate()}>{t('fabricate')}</Button>
        )}
      </div>}
    </section>
  );
};
