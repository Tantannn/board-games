import { useState } from 'react';
import { Button, NumberStepper } from '@/ui';
import { ABILITIES, RES, type AbilityId } from '../../constants';
import { t, nameOf } from '../../messages';
import { hasPerk } from '../../rules/perks';
import { defendersAt, ownBuildings, rivalBuildings } from './actionChoices';
import { OptionSelect, optLabel, split, type FormProps } from './fields';

type Field = 'card' | 'target' | 'mine' | 'theirs' | 'res' | 'building' | 'defender' | 'loot' | 'n' | 'discards';
const FIELDS: Readonly<Partial<Record<AbilityId, readonly Field[]>>> = {
  BC02: ['target'], BC09: ['target'], BC03: ['target'], BC06: ['target'], BC17: ['discards'], BC20: ['target', 'loot'], BC24: ['res'],
  farswap: ['mine', 'theirs'], pressgang: ['n', 'res'], execute: ['n'], abduct: ['card'], trade: ['building', 'res'],
  rifles: ['defender'], nurture: ['building'], prune: ['building'],
};

const buttonLabel = (used: boolean, claimed: boolean): 'abilityUsed' | 'abilityClaimed' | 'doIt' => {
  if (used) return 'abilityUsed';
  return claimed ? 'abilityClaimed' : 'doIt';
};

interface AbilityPanelProps extends FormProps {
  readonly use: (id: string, params: unknown) => void;
}

const Row = ({ id, G, me, names, picked, use }: AbilityPanelProps & { readonly id: AbilityId }) => {
  const [v, setV] = useState<Partial<Record<Field, string>>>({});
  const [n, setN] = useState(1);
  const [drop, setDrop] = useState<number[]>([]);

  const set = (f: Field) => (x: string) => setV({ ...v, [f]: x });
  const fields = FIELDS[id] ?? [];
  const def: { readonly perk: string; readonly kind?: string; readonly once?: boolean } = ABILITIES[id];
  const used = def.once === true && (G.turn?.used.includes(id) ?? false);
  const claimed = def.kind === undefined && (G.turn?.secured.includes(def.perk) ?? false);
  const rivals = Object.keys(G.p).filter((p) => p !== me);
  const foe = v.target ? G.p[v.target] : undefined;
  const cards = G.court.row.flatMap((s, i) => (s ? [{ value: String(i), text: `${i + 1}. ${nameOf('card', s.card)}` }] : []));
  const res = RES.map((r) => ({ value: r, text: t(`res.${r}`) }));
  const loot = foe ? [
    ...foe.guilds.map((g) => ({ value: `guild:${g}`, text: nameOf('card', g) })),
    ...RES.filter((r) => foe.res[r] > 0).map((r) => ({ value: `res:${r}`, text: t(`res.${r}`) })),
  ] : [];
  const buildings = id === 'trade' ? rivalBuildings(G, me) : ownBuildings(G, me, false);
  const params = (): unknown => {
    const b = split(v.building ?? '');
    const [lootKind = '', lootId = ''] = (v.loot ?? '').split(':');
    return {
      sys: picked[0], from: picked[0], to: picked[1], defender: v.defender ?? defendersAt(G, picked[1], me)[0],
      card: Number(v.card), target: v.target, mine: id === 'BC17' ? drop : Number(v.mine), theirs: Number(v.theirs),
      ...(v.building ? { sys: b.sys, idx: b.idx } : {}), give: v.res, n,
      ...(id === 'BC24' ? { from: v.res } : {}),
      ...(id === 'pressgang' ? { gain: Array.from({ length: n }, () => v.res) } : {}),
      ...(lootKind === 'guild' ? { guild: lootId } : {}), ...(lootKind === 'res' ? { res: lootId } : {}),
    };
  };
  return (
    <li className="eg-ability">
      <strong>{nameOf('ability', id)}</strong>
      <span className="tb-muted">{nameOf(def.perk.startsWith('BC') ? 'cardText' : 'loreText', def.perk)}</span>
      {fields.includes('card') && <OptionSelect label={t('fCard')} value={v.card ?? ''} onChange={set('card')} options={cards} />}
      {fields.includes('target') && <OptionSelect label={t('fTarget')} value={v.target ?? ''} onChange={set('target')} options={rivals.map((r) => ({ value: r, text: names[r] ?? r }))} />}
      {fields.includes('loot') && <OptionSelect label={t('fLootOne')} value={v.loot ?? ''} onChange={set('loot')} options={loot} />}
      {fields.includes('mine') && <OptionSelect label={t('fMine')} value={v.mine ?? ''} onChange={set('mine')} options={G.myHand.map((c, i) => ({ value: String(i), text: t('card', { suit: t(`suit.${c.suit}`), rank: c.rank }) }))} />}
      {fields.includes('theirs') && <OptionSelect label={t('fTheirs')} value={v.theirs ?? ''} onChange={set('theirs')} options={(G.myPeek?.cards ?? []).map((c, i) => ({ value: String(i), text: t('card', { suit: t(`suit.${c.suit}`), rank: c.rank }) }))} />}
      {fields.includes('discards') && (
        <div className="eg-row" role="group" aria-label={t('fDiscards')}>
          {G.myHand.map((c, i) => (
            <Button key={`${c.suit}${c.rank}`} size="sm" variant={drop.includes(i) ? 'primary' : 'secondary'} aria-pressed={drop.includes(i)}
              onClick={() => setDrop(drop.includes(i) ? drop.filter((x) => x !== i) : [...drop, i])}>{t('card', { suit: t(`suit.${c.suit}`), rank: c.rank })}</Button>
          ))}
        </div>
      )}
      {fields.includes('res') && <OptionSelect label={t('fResource')} value={v.res ?? ''} onChange={set('res')} options={res} />}
      {fields.includes('n') && <NumberStepper label={t('fCount')} value={n} min={1} max={Math.max(1, G.p[me]?.captives.length ?? 1)} onChange={setN} lessLabel="-" moreLabel="+" />}
      {fields.includes('building') && <OptionSelect label={t('fPiece')} value={v.building ?? ''} onChange={set('building')} options={buildings.map((o) => ({ value: o.value, text: optLabel(o, names, G) }))} />}
      <Button size="sm" disabled={used || claimed} onClick={() => use(id, params())}>{t(buttonLabel(used, claimed))}</Button>
    </li>
  );
};

export const AbilityPanel = (props: AbilityPanelProps) => {
  const ids = (Object.keys(ABILITIES) as AbilityId[]).filter((id) => hasPerk(props.G, props.me, ABILITIES[id].perk) && (id !== 'farswap' || props.G.myPeek !== null));
  if (ids.length === 0) return null;
  return (
    <section>
      <h4>{t('abilities')}</h4>
      <ul className="eg-abilities">{ids.map((id) => <Row key={id} id={id} {...props} />)}</ul>
    </section>
  );
};
