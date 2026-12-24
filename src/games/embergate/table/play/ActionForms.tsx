import { useState } from 'react';
import { Button, NumberStepper, Select } from '@/ui';
import { AMBS, DIE_KINDS, GUILD_RAID, RES, SLOT_KEYS, type ActionKind, type DieKind } from '../../constants';
import type { Loot } from '../../rules/battleLogic';
import { t, nameOf } from '../../messages';
import { hasPerk } from '../../rules/perks';
import { SYS_BY_ID } from '../../rules/mapData';
import { clusterRes } from '../../rules/mapLogic';
import type { EmbergateView } from '../../types';
import {
  controlledCities, damagedShips, defendersAt, liveClusters, ownBuildings, rivalBuildings, taxable, type Option,
} from './actionChoices';

export interface FormProps {
  readonly G: EmbergateView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly picked: readonly string[];
  readonly run: (params: unknown) => void;
}

const optLabel = (o: Option, names: Readonly<Record<string, string>>, G: EmbergateView): string => {
  const b = G.blds[o.sys]?.[o.idx];
  const what = b ? t(`bld.${b.kind}`) : '';
  return `${nameOf('sys', o.sys)} · ${what} · ${names[b?.owner ?? ''] ?? ''}${b?.dmg ? ` (${t('damaged')})` : ''}`;
};

const OptionSelect = ({ value, onChange, options, label, none }: {
  readonly value: string; readonly onChange: (v: string) => void;
  readonly options: readonly { readonly value: string; readonly text: string }[]; readonly label: string; readonly none?: string;
}) => (
  <label className="eg-field">{label}{' '}
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{none ?? '—'}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
    </Select>
  </label>
);

const split = (v: string): { sys: string; idx: number } => {
  const [sys = '', idx = '0'] = v.split(':');
  return { sys, idx: Number(idx) };
};

const TaxForm = ({ G, me, names, run }: FormProps) => {
  const [v, setV] = useState('');
  const [res, setRes] = useState('');

  const options = taxable(G, me).map((o) => ({ value: o.value, text: optLabel(o, names, G) }));
  const def = v === '' ? undefined : SYS_BY_ID[split(v).sys];
  const gate = def?.kind === 'gate';
  return (
    <>
      <OptionSelect label={t('fCity')} value={v} onChange={setV} options={options} />
      {gate && <OptionSelect label={t('fResource')} value={res} onChange={setRes} options={clusterRes(def.cluster).map((r) => ({ value: r, text: t(`res.${r}`) }))} />}
      <Button variant="primary" size="sm" disabled={v === '' || (gate && res === '')} onClick={() => run({ ...split(v), ...(gate ? { res } : {}) })}>{t('doIt')}</Button>
    </>
  );
};

const BuildForm = ({ G, me, picked, run }: FormProps) => {
  const [kind, setKind] = useState<'city' | 'port' | 'ship'>('ship');

  const sys = picked[0];
  const left = G.p[me];
  return (
    <>
      <label className="eg-field">{t('fKind')}{' '}
        <Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          {(['ship', 'city', 'port'] as const).map((k) => <option key={k} value={k}>{t(`bld.${k}`)}</option>)}
        </Select>
      </label>
      <span className="tb-muted">{sys ? nameOf('sys', sys) : t('fNeedPick')}{left ? ` · ${left.ships}/${left.cities}/${left.ports}` : ''}</span>
      <Button variant="primary" size="sm" disabled={sys === undefined} onClick={() => run({ kind, sys })}>{t('doIt')}</Button>
    </>
  );
};

const RepairForm = ({ G, me, names, run }: FormProps) => {
  const [a, setA] = useState('');

  const options = [
    ...damagedShips(G, me).map((sys) => ({ value: `ship:${sys}`, text: t('ship.piece', { n: G.fleet[sys]?.[me]?.dmg ?? 0, sys: nameOf('sys', sys) }) })),
    ...ownBuildings(G, me, true).map((o) => ({ value: `bld:${o.value}`, text: optLabel(o, names, G) })),
  ];
  const [kind = '', rest = ''] = a.split(/:(.*)/s);
  const target = kind === 'ship' ? { kind: 'ship', sys: rest } : { kind: 'bld', ...split(rest) };
  return (
    <>
      <OptionSelect label={t('fPiece')} value={a} onChange={setA} options={options} />
      <Button variant="primary" size="sm" disabled={a === ''} onClick={() => run({ targets: [target] })}>{t('doIt')}</Button>
    </>
  );
};

const MoveForm = ({ G, me, picked, run }: FormProps) => {
  const [fresh, setFresh] = useState(1);
  const [dmg, setDmg] = useState(0);

  const [from, to] = picked;
  const have = from ? G.fleet[from]?.[me] : undefined;
  return (
    <>
      <span>{t('fFrom')}: {from ? nameOf('sys', from) : '—'} → {t('fTo')}: {to ? nameOf('sys', to) : '—'}</span>
      <NumberStepper label={t('fresh')} value={fresh} min={0} max={have?.fresh ?? 0} onChange={setFresh} lessLabel="-" moreLabel="+" />
      <NumberStepper label={t('damaged')} value={dmg} min={0} max={have?.dmg ?? 0} onChange={setDmg} lessLabel="-" moreLabel="+" />
      <Button variant="primary" size="sm" disabled={!from || !to || fresh + dmg === 0} onClick={() => run({ from, to, fresh, dmg })}>{t('doIt')}</Button>
    </>
  );
};

const slotLoot = (slot: number): Loot => ({ slot });
const guildLoot = (guild: string): Loot => ({ guild });

const DICE_LABEL = { skirmish: 'fSkirmish', assault: 'fAssault', raid: 'fRaid' } as const;

const BattleForm = ({ G, me, names, picked, run }: FormProps) => {
  const [def, setDef] = useState('');
  const [dice, setDice] = useState<Record<DieKind, number>>({ skirmish: 1, assault: 0, raid: 0 });
  const [ransack, setRansack] = useState('');
  const [raidLoot, setRaidLoot] = useState<Loot[]>([]);
  const [focus, setFocus] = useState(false);
  const [warMove, setWarMove] = useState<'' | 'before' | 'after'>('');

  const sys = picked[0];
  const rivals = defendersAt(G, sys, me);
  const warrior = hasPerk(G, me, 'warMove') && (G.turn?.mode === 'copy' || G.turn?.mode === 'pivot');
  const warTo = warrior && sys !== undefined && picked[1] !== undefined ? picked[1] : undefined;
  const moveFrom = warMove === 'before' ? warTo : undefined;
  const moveAfter = warMove === 'after' ? warTo : undefined;
  const gateDice = (sys !== undefined && SYS_BY_ID[sys]?.kind === 'gate' && hasPerk(G, me, 'BC08') ? 2 : 0) + (hasPerk(G, me, 'committed') ? 2 : 0);
  const fresh = sys ? (G.fleet[sys]?.[me]?.fresh ?? 0) + (moveFrom ? (G.fleet[moveFrom]?.[me]?.fresh ?? 0) : 0) + gateDice : 0;
  const total = dice.skirmish + dice.assault + dice.raid;
  const choice = rivals.includes(def) ? def : (rivals[0] ?? '');
  const ransackOpts = hasPerk(G, choice, 'beloved') ? [] : G.court.row.flatMap((slot, i) => (slot?.agents.includes(choice) ? [{ value: String(i), text: `${i + 1}. ${nameOf('card', slot.card)}` }] : []));
  const pick = ransackOpts.some((o) => o.value === ransack) ? ransack : (ransackOpts[0]?.value ?? '');
  const foe = G.p[choice];
  const targets = dice.raid > 0 && foe ? [
    ...foe.slots.flatMap((r, i) => (r ? [{ pick: slotLoot(i), text: t('lootSlot', { res: t(`res.${r}`), keys: SLOT_KEYS[i] ?? 0 }) }] : [])),
    ...foe.guilds.map((g) => ({ pick: guildLoot(g), text: t('lootGuild', { card: nameOf('card', g), keys: GUILD_RAID[g] ?? 0 }) })),
  ] : [];
  const rank = (p: Loot): number => raidLoot.findIndex((x) => ('slot' in x && 'slot' in p ? x.slot === p.slot : 'guild' in x && 'guild' in p && x.guild === p.guild));
  return (
    <>
      <span>{t('fSystem')}: {sys ? nameOf('sys', sys) : t('fNeedPick')}</span>
      <OptionSelect label={t('fDefender')} value={choice} onChange={setDef} options={rivals.map((id) => ({ value: id, text: names[id] ?? id }))} />
      {DIE_KINDS.map((k) => (
        <NumberStepper key={k} label={t(DICE_LABEL[k])} value={dice[k]} min={0} max={Math.max(0, fresh - total + dice[k])} lessLabel="-" moreLabel="+"
          onChange={(n) => setDice({ ...dice, [k]: n })} />
      ))}
      {ransackOpts.length > 0 && (
        <OptionSelect label={t('fRansack')} value={pick} onChange={setRansack} options={ransackOpts} />
      )}
      {targets.length > 0 && (
        <div className="eg-row" role="group" aria-label={t('fLoot')}>
          <span>{t('fLoot')}</span>
          {targets.map((x) => {
            const n = rank(x.pick);
            return (
              <Button key={x.text} size="sm" variant={n >= 0 ? 'primary' : 'secondary'} aria-pressed={n >= 0}
                onClick={() => setRaidLoot(n >= 0 ? raidLoot.filter((_, i) => i !== n) : [...raidLoot, x.pick])}>
                {n >= 0 ? `${n + 1}. ` : ''}{x.text}
              </Button>
            );
          })}
        </div>
      )}
      {warrior && (
        <label className="eg-field">{t('fWarMove')}{' '}
          <Select value={warMove} onChange={(e) => setWarMove(e.target.value as typeof warMove)}>
            <option value="">—</option>
            <option value="before">{t('warBefore')}</option>
            <option value="after">{t('warAfter')}</option>
          </Select>
        </label>
      )}
      {warrior && <span className="tb-muted">{t('warHint')}</span>}
      <label className="eg-check"><input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} /> {t('fFocus')}</label>
      <Button variant="primary" size="sm" disabled={!sys || choice === '' || total === 0} onClick={() => run({ sys, defender: choice, dice, ...(pick === '' ? {} : { ransack: Number(pick) }), ...(targets.length > 0 && raidLoot.length > 0 ? { loot: raidLoot } : {}), ...(moveFrom ? { moveFrom } : {}), ...(moveAfter ? { moveAfter } : {}), ...(focus ? { focus } : {}) })}>{t('doIt')}</Button>
    </>
  );
};

const cardOptions = (G: EmbergateView) =>
  G.court.row.flatMap((slot, i) => (slot ? [{ value: String(i), text: `${i + 1}. ${nameOf('card', slot.card)}` }] : []));

const InfluenceForm = ({ G, run }: FormProps) => {
  const [v, setV] = useState('');

  return (
    <>
      <OptionSelect label={t('fCard')} value={v} onChange={setV} options={cardOptions(G)} />
      <Button variant="primary" size="sm" disabled={v === ''} onClick={() => run({ card: Number(v) })}>{t('doIt')}</Button>
    </>
  );
};

const NO_CHOICE = () => ({ value: 'none', text: t('fNoChoice') });

/** What a Clamor card needs chosen, keyed by card id. */
export const VoxChoice = ({ card, G, me, names, value, onChange }: {
  readonly card: string; readonly G: EmbergateView; readonly me: string; readonly names: Readonly<Record<string, string>>;
  readonly value: string; readonly onChange: (v: string) => void;
}) => {
  switch (card) {
    case 'BC26': return <OptionSelect label={t('fCluster')} value={value} onChange={onChange} options={liveClusters(G).map((k) => ({ value: String(k), text: nameOf('cluster', String(k)) }))} />;
    case 'BC27': return <OptionSelect label={t('fChoice')} value={value} onChange={onChange} options={[NO_CHOICE(), ...AMBS.map((a) => ({ value: a, text: t(`amb.${a}`) }))]} />;
    case 'BC28': return <OptionSelect label={t('fChoice')} value={value} onChange={onChange} options={[NO_CHOICE(), ...RES.map((r) => ({ value: r, text: t(`res.${r}`) }))]} />;
    case 'BC29': return <OptionSelect label={t('fChoice')} value={value} onChange={onChange} options={[NO_CHOICE(), ...controlledCities(G, me).map((o) => ({ value: o.value, text: optLabel(o, names, G) }))]} />;
    case 'BC30': return <OptionSelect label={t('fChoice')} value={value} onChange={onChange} options={[NO_CHOICE(), ...Object.entries(G.p).filter(([id]) => id !== me).flatMap(([, p]) => p.guilds).map((g) => ({ value: g, text: nameOf('card', g) }))]} />;
    default: return null;
  }
};

export const voxParam = (card: string, v: string): unknown => {
  if (card === 'BC26') return Number(v);
  if (card === 'BC29') return v === 'none' ? v : { ...split(v), seize: true };
  return v;
};

const SecureForm = ({ G, me, names, run }: FormProps) => {
  const [v, setV] = useState('');
  const [choice, setChoice] = useState('');
  const [inf, setInf] = useState('');
  const [after, setAfter] = useState(false);

  const charisma = hasPerk(G, me, 'charisma') && (G.turn?.mode === 'copy' || G.turn?.mode === 'pivot');
  const card = v === '' ? undefined : G.court.row[Number(v)]?.card;
  const needs = card !== undefined && ['BC26', 'BC27', 'BC28', 'BC29', 'BC30'].includes(card);
  return (
    <>
      <OptionSelect label={t('fCard')} value={v} onChange={(x) => { setV(x); setChoice(''); }} options={cardOptions(G)} />
      {card && needs && <VoxChoice card={card} G={G} me={me} names={names} value={choice} onChange={setChoice} />}
      {charisma && <OptionSelect label={t('fInfluence')} value={inf} onChange={setInf} options={cardOptions(G)} />}
      {charisma && inf !== '' && <label className="eg-check"><input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} /> {t('fAfter')}</label>}
      <Button variant="primary" size="sm" disabled={v === '' || (needs && choice === '')}
        onClick={() => run({ card: Number(v), ...(needs && card ? { choice: voxParam(card, choice) } : {}), ...(charisma && inf !== '' ? { inf: Number(inf), infAfter: after } : {}) })}>{t('doIt')}</Button>
    </>
  );
};

export const FORMS: Readonly<Record<ActionKind, (p: FormProps) => React.JSX.Element>> = {
  tax: TaxForm, build: BuildForm, repair: RepairForm, move: MoveForm, battle: BattleForm, influence: InfluenceForm, secure: SecureForm,
};
export { OptionSelect, optLabel, split };
