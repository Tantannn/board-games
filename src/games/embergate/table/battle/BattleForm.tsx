import { useState } from 'react';
import { Button, NumberStepper, Select } from '@/ui';
import { DIE_KINDS, GUILD_RAID, SLOT_KEYS, type DieKind } from '../../constants';
import { t, nameOf } from '../../messages';
import { diceCap, type Loot } from '../../rules/battleLogic';
import { hasPerk } from '../../rules/perks';
import { needsChoice, NO_VOX, VoxChoice, voxParam } from '../court/VoxChoice';
import { defendersAt } from '../play/actionChoices';
import { OptionSelect, type FormProps } from '../play/fields';
import { DICE_LABEL } from '../status/describeDice';

const slotLoot = (slot: number): Loot => ({ slot });
const guildLoot = (guild: string): Loot => ({ guild });

export const BattleForm = ({ G, me, names, picked, run }: FormProps) => {
  const [def, setDef] = useState('');
  const [dice, setDice] = useState<Record<DieKind, number>>({ skirmish: 1, assault: 0, raid: 0 });
  const [ransack, setRansack] = useState('');
  const [raidLoot, setRaidLoot] = useState<Loot[]>([]);
  const [choice, setChoice] = useState(NO_VOX);
  const [focus, setFocus] = useState(false);
  const [warMove, setWarMove] = useState<'' | 'before' | 'after'>('');

  const sys = picked[0];
  const rivals = defendersAt(G, sys, me);
  const warrior = hasPerk(G, me, 'warMove') && (G.turn?.mode === 'copy' || G.turn?.mode === 'pivot');
  const warTo = warrior && sys !== undefined && picked[1] !== undefined ? picked[1] : undefined;
  const moveFrom = warMove === 'before' ? warTo : undefined;
  const moveAfter = warMove === 'after' ? warTo : undefined;
  const total = dice.skirmish + dice.assault + dice.raid;
  const foeId = rivals.includes(def) ? def : (rivals[0] ?? '');
  const cap = sys ? diceCap(G, me, sys, foeId, moveFrom ? (G.fleet[moveFrom]?.[me]?.fresh ?? 0) : 0) : 0;
  const ransackOpts = hasPerk(G, foeId, 'beloved') ? [] : G.court.row.flatMap((slot, i) => (slot?.agents.includes(foeId) ? [{ value: String(i), text: `${i + 1}. ${nameOf('card', slot.card)}` }] : []));
  const pick = ransackOpts.some((o) => o.value === ransack) ? ransack : (ransackOpts[0]?.value ?? '');
  const prize = pick === '' ? undefined : G.court.row[Number(pick)]?.card;
  const vox = prize !== undefined && needsChoice(prize) ? prize : undefined;
  const foe = G.p[foeId];
  const targets = dice.raid > 0 && foe ? [
    ...foe.slots.flatMap((r, i) => (r ? [{ pick: slotLoot(i), text: t('lootSlot', { res: t(`res.${r}`), keys: SLOT_KEYS[i] ?? 0 }) }] : [])),
    ...foe.guilds.map((g) => ({ pick: guildLoot(g), text: t('lootGuild', { card: nameOf('card', g), keys: GUILD_RAID[g] ?? 0 }) })),
  ] : [];
  const rank = (p: Loot): number => raidLoot.findIndex((x) => ('slot' in x && 'slot' in p ? x.slot === p.slot : 'guild' in x && 'guild' in p && x.guild === p.guild));
  return (
    <>
      <span>{t('fSystem')}: {sys ? nameOf('sys', sys) : t('fNeedPick')}</span>
      <OptionSelect label={t('fDefender')} value={foeId} onChange={setDef} options={rivals.map((id) => ({ value: id, text: names[id] ?? id }))} />
      {DIE_KINDS.map((k) => (
        <NumberStepper key={k} label={t(DICE_LABEL[k])} value={dice[k]} min={0} max={Math.max(0, cap - total + dice[k])} lessLabel="-" moreLabel="+"
          onChange={(n) => setDice({ ...dice, [k]: n })} />
      ))}
      {ransackOpts.length > 0 && (
        <OptionSelect label={t('fRansack')} value={pick} onChange={(x) => { setRansack(x); setChoice(NO_VOX); }} options={ransackOpts} />
      )}
      {vox && <VoxChoice card={vox} G={G} me={me} names={names} slot={Number(pick)} value={choice} onChange={setChoice} />}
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
      <Button variant="primary" size="sm" data-hint="run" disabled={!sys || foeId === '' || total === 0 || total > cap} onClick={() => run({ sys, defender: foeId, dice, ...(pick === '' ? {} : { ransack: Number(pick) }), ...(vox && choice.value !== '' ? { choice: voxParam(vox, choice) } : {}), ...(targets.length > 0 && raidLoot.length > 0 ? { loot: raidLoot } : {}), ...(moveFrom ? { moveFrom } : {}), ...(moveAfter ? { moveAfter } : {}), ...(focus ? { focus } : {}) })}>{t('doIt')}</Button>
    </>
  );
};
