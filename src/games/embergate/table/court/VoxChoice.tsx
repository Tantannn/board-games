import { AMBS, RES } from '../../constants';
import { t, nameOf } from '../../messages';
import { canDeclare } from '../../rules/declareLogic';
import type { EmbergateView } from '../../types';
import { controlledCities, liveClusters } from '../play/actionChoices';
import { DeclareExtras, NO_EXTRAS, type Extras } from '../play/DeclareExtras';
import { OptionSelect, optLabel, split } from '../play/fields';

/** The choice made for a Clamor card; `extras` only matter when it declares an ambition. */
export interface VoxPick { readonly value: string; readonly extras: Extras }
export const NO_VOX: VoxPick = { value: '', extras: NO_EXTRAS };

const NONE = 'none';
export const needsChoice = (card: string): boolean => ['BC26', 'BC27', 'BC28', 'BC29', 'BC30'].includes(card);

const NO_CHOICE = () => ({ value: NONE, text: t('fNoChoice') });

/** What a Clamor card needs chosen, keyed by card id. */
export const VoxChoice = ({ card, G, me, names, slot, value, onChange }: {
  readonly card: string; readonly G: EmbergateView; readonly me: string; readonly names: Readonly<Record<string, string>>;
  readonly slot: number; readonly value: VoxPick; readonly onChange: (v: VoxPick) => void;
}) => {
  const pick = (x: string) => onChange({ ...value, value: x });
  switch (card) {
    case 'BC26': return <OptionSelect label={t('fCluster')} value={value.value} onChange={pick} options={liveClusters(G).map((k) => ({ value: String(k), text: nameOf('cluster', String(k)) }))} />;
    case 'BC27': return (
      <>
        <OptionSelect label={t('fChoice')} value={value.value} onChange={pick} options={[NO_CHOICE(), ...(canDeclare(G, me) ? AMBS : []).map((a) => ({ value: a, text: t(`amb.${a}`) }))]} />
        {value.value !== '' && value.value !== NONE && <DeclareExtras G={G} me={me} names={names} late skip={slot} value={value.extras} onChange={(extras) => onChange({ ...value, extras })} />}
      </>
    );
    case 'BC28': return <OptionSelect label={t('fChoice')} value={value.value} onChange={pick} options={[NO_CHOICE(), ...RES.map((r) => ({ value: r, text: t(`res.${r}`) }))]} />;
    case 'BC29': return <OptionSelect label={t('fChoice')} value={value.value} onChange={pick} options={[NO_CHOICE(), ...controlledCities(G, me).map((o) => ({ value: o.value, text: optLabel(o, names, G) }))]} />;
    case 'BC30': return <OptionSelect label={t('fChoice')} value={value.value} onChange={pick} options={[NO_CHOICE(), ...Object.entries(G.p).filter(([id]) => id !== me).flatMap(([, p]) => (p.guilds.includes('BC22') ? ['BC22'] : p.guilds)).map((g) => ({ value: g, text: nameOf('card', g) }))]} />;
    default: return null;
  }
};

export const voxParam = (card: string, { value, extras }: VoxPick): unknown => {
  if (value === NONE) return value;
  if (card === 'BC26') return Number(value);
  if (card === 'BC27') return { ...extras, declare: value };
  if (card === 'BC29') return { ...split(value), seize: true };
  return value;
};
