import { useState } from 'react';
import { Button, NumberStepper, Select } from '@/ui';
import type { ActionKind } from '../../constants';
import { t, nameOf } from '../../messages';
import { hasPerk } from '../../rules/perks';
import { SYS_BY_ID } from '../../rules/mapData';
import { clusterRes } from '../../rules/mapLogic';
import type { EmbergateView } from '../../types';
import { BattleForm } from '../battle/BattleForm';
import { needsChoice, NO_VOX, VoxChoice, voxParam } from '../court/VoxChoice';
import { damagedShips, ownBuildings, taxable } from './actionChoices';
import { OptionSelect, optLabel, split, type FormProps } from './fields';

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
      <Button variant="primary" size="sm" data-hint="run" disabled={v === '' || (gate && res === '')} onClick={() => run({ ...split(v), ...(gate ? { res } : {}) })}>{t('doIt')}</Button>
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
      <Button variant="primary" size="sm" data-hint="run" disabled={sys === undefined} onClick={() => run({ kind, sys })}>{t('doIt')}</Button>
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
      <Button variant="primary" size="sm" data-hint="run" disabled={a === ''} onClick={() => run({ targets: [target] })}>{t('doIt')}</Button>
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
      <Button variant="primary" size="sm" data-hint="run" disabled={!from || !to || fresh + dmg === 0} onClick={() => run({ from, to, fresh, dmg })}>{t('doIt')}</Button>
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
      <Button variant="primary" size="sm" data-hint="run" disabled={v === ''} onClick={() => run({ card: Number(v) })}>{t('doIt')}</Button>
    </>
  );
};

const SecureForm = ({ G, me, names, run }: FormProps) => {
  const [v, setV] = useState('');
  const [choice, setChoice] = useState(NO_VOX);
  const [inf, setInf] = useState('');
  const [after, setAfter] = useState(false);

  const charisma = hasPerk(G, me, 'charisma') && (G.turn?.mode === 'copy' || G.turn?.mode === 'pivot');
  const card = v === '' ? undefined : G.court.row[Number(v)]?.card;
  const needs = card !== undefined && needsChoice(card);
  return (
    <>
      <OptionSelect label={t('fCard')} value={v} onChange={(x) => { setV(x); setChoice(NO_VOX); }} options={cardOptions(G)} />
      {card && needs && <VoxChoice card={card} G={G} me={me} names={names} slot={Number(v)} value={choice} onChange={setChoice} />}
      {charisma && <OptionSelect label={t('fInfluence')} value={inf} onChange={setInf} options={cardOptions(G)} />}
      {charisma && inf !== '' && <label className="eg-check"><input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} /> {t('fAfter')}</label>}
      <Button variant="primary" size="sm" data-hint="run" disabled={v === '' || (needs && choice.value === '')}
        onClick={() => run({ card: Number(v), ...(needs && card ? { choice: voxParam(card, choice) } : {}), ...(charisma && inf !== '' ? { inf: Number(inf), infAfter: after } : {}) })}>{t('doIt')}</Button>
    </>
  );
};

export const FORMS: Readonly<Record<ActionKind, (p: FormProps) => React.JSX.Element>> = {
  tax: TaxForm, build: BuildForm, repair: RepairForm, move: MoveForm, battle: BattleForm, influence: InfluenceForm, secure: SecureForm,
};
