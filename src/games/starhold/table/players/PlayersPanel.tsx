import type { SeatStatus } from '@/lib';
import { AvatarZoom, Collapsible, SeatTag, type AvatarId } from '@/ui';
import type { ReactNode } from 'react';
import { slotOf } from '../../constants';
import { chipSprite, creditsSprite, sectorBackSprite } from '../../assets';
import { t } from '../../messages';
import { stationSize } from '../../sectors/sectorLogic';
import type { ScoreBreakdown } from '../../scoring/scoringLogic';
import type { StarholdView } from '../../types';
import { ROLE_ICON } from '../cards/roleIcons';
import { SectorCard } from '../cards/SectorCard';

interface PlayersPanelProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
  /** Live score per player; null for spectators and after the game ends. */
  readonly scores: Readonly<Record<string, ScoreBreakdown>> | null;
  /** Show a button on each sector; used by targeting abilities. */
  readonly renderSectorAction?: ((player: string, index: number) => ReactNode) | undefined;
}

const revealedRole = (G: StarholdView, id: string): string =>
  G.roleDeck.filter((r) => G.reveals[r] === id).map((r) => t(`role.${r}`)).join(', ');

export const PlayersPanel = ({ G, me, names, avatars, status, scores, renderSectorAction }: PlayersPanelProps) => (
  <Collapsible title={t('players')} className="sh-panel">
    <ul className="sh-players" data-tour="players">
      {Object.entries(G.players).map(([id, p]) => {
        const turnStage = G.stage.kind === 'turn' && G.stage.actor === id ? G.stage : null;
        const actor = turnStage !== null;
        const picking = G.stage.kind === 'draft' && G.stage.steps[G.stage.step]?.player === id;
        return (
          <li key={id} className={`sh-player sh-owner-${id} ${actor || picking ? 'sh-player-active' : ''} ${G.left.includes(id) ? 'sh-player-left' : ''}`}>
            <details className="sh-fold" open={id === me || actor}>
            <summary className="sh-player-head">
              <span className="sh-swatch" aria-hidden="true" />
              <AvatarZoom seat={id} id={avatars[id] ?? 'propeller'} name={names[id] ?? id}
 labels={{ enlarge: t('enlargePawn'), close: t('close') }} /><strong>{names[id] ?? id}</strong>
              {scores?.[id] && <span className="sh-score-tag" title={`${t('score.live')}. ${t('score.liveHint')}`} aria-label={`${t('score.live')}: ${scores[id].total}`}>★ {scores[id].total}</span>}
              <SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} />
              {turnStage && <span className="sh-turn-tag">{ROLE_ICON[turnStage.call]} {t('roleBadge', { n: slotOf(turnStage.call) })}</span>}
              {picking && <span className="sh-turn-tag">🎲 {t('pickingNow', { name: '' }).trim()}</span>}
              {id === me && <span className="sh-muted">{t('you')}</span>}
              {G.chip === id && <img className="sh-chip-img" src={chipSprite()} alt={t('chip')} title={t('chip')} />}
              {G.left.includes(id) && <span className="sh-badge">{t('leftTag')}</span>}
              <span className="sh-spacer" />
              <span className="sh-muted">{t('stationProgress', { n: stationSize(p.station), total: G.goal })}</span>
              <span className="sh-credits"><img className="sh-coin-img" src={creditsSprite()} alt="" /> {p.credits}</span>
              <span className="sh-muted"><img className="sh-back-img" src={sectorBackSprite()} alt="" /> {(G.handSizes[id] ?? 0) === 1 ? t('handCountOne') : t('handCount', { n: G.handSizes[id] ?? 0 })}</span>
            </summary>
            <div className="sh-player-roles">{revealedRole(G, id) !== '' ? revealedRole(G, id) : '\u00a0'}</div>
            <div className="sh-cards sh-station">
              {p.station.length === 0 && <span className="sh-muted sh-station-empty">{t('stationEmpty')}</span>}
              {p.station.map((s, i) => (
                <div key={`${s}-${i}`} className="sh-station-item">
                  <SectorCard id={s} />
                  {renderSectorAction?.(id, i)}
                </div>
              ))}
              {p.tucked > 0 && <span className="sh-muted">+{p.tucked}</span>}
            </div>
            </details>
          </li>
        );
      })}
    </ul>
  </Collapsible>
);
