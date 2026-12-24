import type { SeatStatus } from '@/lib';
import { AvatarZoom, Collapsible, SeatTag, ZoomImage, type AvatarId } from '@/ui';
import { leaderArt, loreIcon, resIcon } from '../../assets';
import { RES, LEADERS } from '../../constants';
import { t, nameOf } from '../../messages';
import { resCap } from '../../rules/helpers';
import type { EmbergateView } from '../../types';

interface PlayersPanelProps {
  readonly G: EmbergateView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
}

const zoom = { enlarge: t('enlargeImage'), close: t('close') };

export const PlayersPanel = ({ G, me, names, avatars, status }: PlayersPanelProps) => (
  <Collapsible title={t('players')}>
    <ol className="eg-players" data-tour="players">
      {Object.entries(G.p).map(([id, p]) => (
        <li key={id} className={`eg-player tb-p${id} ${G.actor === id && G.phase !== 'over' ? 'tb-active' : ''}`}>
          <ZoomImage className="eg-portrait" src={leaderArt(p.leader)} alt={nameOf('leader', p.leader)} labels={zoom}
            caption={LEADERS[p.leader].map((tr) => nameOf('trait', tr)).join(' ')} />
          <div className="eg-pinfo">
            <div className="eg-phead">
              <strong className="tb-who">
                <AvatarZoom seat={id} id={avatars[id] ?? 'propeller'} name={names[id] ?? id} labels={{ enlarge: t('enlargePawn'), close: t('close') }} />
                {' '}{names[id] ?? id}{id === me ? ` ${t('you')}` : ''}
                <SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} />
              </strong>
              <span className="eg-power" title={t('renown')}><b>{p.power}</b><small>{t('renown')}</small></span>
            </div>
            <div className="eg-pleader">
              <ZoomImage className="eg-lore" src={loreIcon(p.lore)} alt={nameOf('lore', p.lore)} labels={zoom} caption={nameOf('loreText', p.lore)} />
              {nameOf('leader', p.leader)} · {nameOf('lore', p.lore)}
            </div>
            <div className="eg-chips">
              {G.initiative === id && <span className="tb-badge">{t('initiative')}</span>}
              {G.round?.seized === id && <span className="tb-badge">{t('seized')}</span>}
              <span className="eg-chip">{t('handCount', { n: G.handSizes[id] ?? 0 })}</span>
              <span className="eg-chip">{t('tokens', { n: RES.reduce((n, r) => n + p.res[r], 0), cap: resCap(G as never, id) })}</span>
              {RES.map((r) => p.res[r] > 0 && (
                <span key={r} className="eg-chip eg-res" title={t(`res.${r}.hint`)}>
                  <ZoomImage src={resIcon(r)} alt={t(`res.${r}`)} labels={zoom} caption={t(`res.${r}.hint`)} />{t(`res.${r}`)} {p.res[r]}
                </span>
              ))}
              {p.unrest.length > 0 && <span className="eg-chip eg-warn">{t('unrest', { list: p.unrest.map((r) => t(`res.${r}`)).join(', ') })}</span>}
              {p.captives.length > 0 && <span className="eg-chip">{t('captives', { n: p.captives.length })}</span>}
              {p.trophies.length > 0 && <span className="eg-chip">{t('trophies', { n: p.trophies.length })}</span>}
            </div>
          </div>
          <details className="eg-more">
            <summary>{t('traits')}</summary>
            <ul>
              {LEADERS[p.leader].map((tr) => <li key={tr}>{nameOf('trait', tr)}</li>)}
              <li><strong>{nameOf('lore', p.lore)}:</strong> {nameOf('loreText', p.lore)}</li>
              {p.guilds.map((g) => <li key={g}><strong>{nameOf('card', g)}:</strong> {nameOf('cardText', g)}</li>)}
            </ul>
            <p className="tb-muted">{t('supply', { ships: p.ships, cities: p.cities, ports: p.ports, agents: p.agents })}</p>
          </details>
        </li>
      ))}
    </ol>
    {G.myPeek && (
      <section>
        <h4>{t('peekTitle', { name: names[G.myPeek.target] ?? G.myPeek.target })}</h4>
        <p>{G.myPeek.cards.map((c) => t('card', { suit: t(`suit.${c.suit}`), rank: c.rank })).join(', ')}</p>
      </section>
    )}
  </Collapsible>
);
