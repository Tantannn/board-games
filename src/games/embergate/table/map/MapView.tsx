import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Button, IconButton, Pressable } from '@/ui';
import { mapArt, pieceIcon, resIcon } from '../../assets';
import { RES } from '../../constants';
import { t, nameOf } from '../../messages';
import { CLUSTERS, EDGES, SYSTEMS, SYS_BY_ID, gateId } from '../../rules/mapData';
import type { EmbergateView } from '../../types';

interface MapViewProps {
  readonly G: EmbergateView;
  readonly names: Readonly<Record<string, string>>;
  readonly picked: readonly string[];
  readonly onPick: (sys: string) => void;
}

const RES_CLASS: Readonly<Record<string, string>> = Object.fromEntries(RES.map((r) => [r, `eg-r-${r}`]));
const RADIUS = 26;

const zoomVar = (zoom: number): CSSProperties & Record<'--eg-zoom', number> => ({ '--eg-zoom': zoom });

const ZOOMS = [1, 1.6, 2.4, 3.2] as const;
const phoneStart = (): number => (window.matchMedia('(max-width: 800px)').matches ? 1 : 0);

export const MapView = ({ G, names, picked, onPick }: MapViewProps) => {
  const scroller = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(phoneStart);

  const zoom = ZOOMS[step] ?? 1;

  // Keep the centre of the board in view after every zoom change.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, [step]);

  return (
  <section className="tb-panel eg-map-panel" aria-label={t('map')} data-tour="board">
    <div ref={scroller} className="eg-map-scroll" style={zoomVar(zoom)}>
    <svg className="eg-map" viewBox="0 0 1280 720" role="group" aria-label={t('map')}>
      <defs>
        {Object.keys(G.p).map((id) => (
          <filter key={id} id={`eg-tint-${id}`} colorInterpolationFilters="sRGB">
            <feFlood style={{ floodColor: `var(--c-p${id})` }} result="c" />
            <feBlend mode="multiply" in="SourceGraphic" in2="c" result="m" />
            <feComponentTransfer in="m" result="b"><feFuncR type="linear" slope="1.35" /><feFuncG type="linear" slope="1.35" /><feFuncB type="linear" slope="1.35" /></feComponentTransfer>
            <feComposite operator="in" in="b" in2="SourceGraphic" />
          </filter>
        ))}
      </defs>
      <image href={mapArt()} x={0} y={0} width={1280} height={720} preserveAspectRatio="xMidYMid slice" />
      {EDGES.map(([a, b]) => {
        const p = SYS_BY_ID[a];
        const q = SYS_BY_ID[b];
        const dead = [p, q].some((x) => x && G.oop.includes(x.cluster));
        return p && q && <line key={`${a}${b}`} className={`eg-edge ${dead ? 'eg-dead' : ''}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
      })}
      {G.oop.map((k) => {
        const p = SYS_BY_ID[gateId((k + CLUSTERS - 1) % CLUSTERS)];
        const q = SYS_BY_ID[gateId((k + 1) % CLUSTERS)];
        return p && q && <line key={`path${k}`} className="eg-edge" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
      })}
      {SYSTEMS.map((s) => {
        const off = G.oop.includes(s.cluster);
        const ships = Object.entries(G.fleet[s.id] ?? {}).filter(([, st]) => st.fresh + st.dmg > 0);
        const blds = G.blds[s.id] ?? [];
        const order = picked.indexOf(s.id);
        return (
          <g key={s.id} className={`eg-sys ${off ? 'eg-dead' : ''} ${order >= 0 ? 'eg-picked' : ''}`}
            transform={`translate(${s.x} ${s.y})`}>
            <title>{nameOf('sys', s.id)}{s.res ? ` · ${nameOf('res', s.res)}` : ''}{off ? ` · ${t('covered')}` : ''}</title>
            {s.kind === 'gate'
              ? <rect className="eg-gate eg-pop" x={-17} y={-17} width={34} height={34} transform="rotate(45)" />
              : <circle className={`eg-planet eg-pop ${RES_CLASS[s.res ?? ''] ?? ''}`} r={RADIUS} />}
            {s.res && <image className="eg-res-icon eg-pop" href={resIcon(s.res)} x={-16} y={-16} width={32} height={32} />}
            <text className="eg-label" y={RADIUS + 18} textAnchor="middle">
              {nameOf('sys', s.id)}{s.kind === 'planet' && s.slots > blds.length ? ` ${'○'.repeat(s.slots - blds.length)}` : ''}
            </text>
            {blds.map((b, i) => (
              <image key={i} className="eg-pop" href={pieceIcon(`${b.kind}${b.dmg ? 'Hurt' : ''}`)} filter={`url(#eg-tint-${b.owner})`}
                x={RADIUS + 4} y={(i - (blds.length - 1) / 2) * 34 - 17} width={34} height={34} />
            ))}
            {ships.map(([owner, st], i) => (
              <g key={owner} className={`tb-p${owner} eg-ships`} transform={`translate(${-RADIUS - 20} ${(i - (ships.length - 1) / 2) * 40})`}>
                <title>{`${names[owner] ?? owner}: ${st.fresh} ${t('fresh')}, ${st.dmg} ${t('damaged')}`}</title>
                <image className="eg-pop" href={pieceIcon(st.fresh === 0 ? 'shipHurt' : 'ship')} filter={`url(#eg-tint-${owner})`} x={-15} y={-17} width={30} height={30} />
                <text className="eg-count" textAnchor="middle" y={22}>{st.fresh}{st.dmg > 0 ? `+${st.dmg}` : ''}</text>
              </g>
            ))}
            {!off && (
              <foreignObject x={-34} y={-34} width={68} height={68}>
                <Pressable className="eg-hit" aria-label={`${nameOf('sys', s.id)}`} aria-pressed={order >= 0} onClick={() => onPick(s.id)} />
              </foreignObject>
            )}
            {order >= 0 && <text className="eg-order" y={-RADIUS - 8} textAnchor="middle">{order + 1}</text>}
          </g>
        );
      })}
    </svg>
    </div>
    <div className="eg-zoom-controls">
      <IconButton label={t('zoomOut')} disabled={step === 0} onClick={() => setStep(step - 1)}>−</IconButton>
      <Button size="sm" onClick={() => setStep(0)}>{t('zoomFit')}</Button>
      <IconButton label={t('zoomIn')} disabled={step === ZOOMS.length - 1} onClick={() => setStep(step + 1)}>+</IconButton>
    </div>
    <p className="tb-muted">{t('pickHint')}</p>
  </section>
  );
};
