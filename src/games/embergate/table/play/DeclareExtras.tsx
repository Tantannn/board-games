import { RES } from '../../constants';
import { t, nameOf } from '../../messages';
import { hasPerk } from '../../rules/perks';
import type { EmbergateView, PlayOpts } from '../../types';
import { OptionSelect } from './fields';

export type Extras = Pick<PlayOpts, 'give' | 'gain' | 'peek'> & { influence: number[] };
export const NO_EXTRAS: Extras = { influence: [] };

interface DeclareExtrasProps {
  readonly G: EmbergateView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  /** Declared mid-turn by a card: too late for Ambitious, and the Senate slot being claimed is no target. */
  readonly late?: boolean;
  readonly skip?: number;
  readonly value: Extras;
  readonly onChange: (x: Extras) => void;
}

/** Leader and guild bonuses that ride on declaring an ambition. */
export const DeclareExtras = ({ G, me, names, late = false, skip, value, onChange }: DeclareExtrasProps) => {
  const rivals = Object.keys(G.p).filter((id) => id !== me);
  const guilds = G.p[me]?.guilds ?? [];
  const cards = G.court.row.flatMap((s, i) => (s && i !== skip ? [{ i, text: `${i + 1}. ${nameOf('card', s.card)}` }] : []));
  return (
    <>
      {hasPerk(G, me, 'generous') && (
        <OptionSelect label={t('fGive')} value={value.give ?? ''} none={guilds[0] ? nameOf('card', guilds[0]) : '—'}
          onChange={(x) => onChange({ ...value, ...(x === '' ? {} : { give: x }) })} options={guilds.map((g) => ({ value: g, text: nameOf('card', g) }))} />
      )}
      {!late && hasPerk(G, me, 'ambitious') && (
        <OptionSelect label={t('fGain')} value={value.gain ?? ''} onChange={(x) => onChange({ ...value, ...(x === '' ? {} : { gain: x as (typeof RES)[number] }) })}
          options={RES.map((r) => ({ value: r, text: t(`res.${r}`) }))} />
      )}
      {hasPerk(G, me, 'BC17') && (
        <OptionSelect label={t('fPeek')} value={value.peek ?? ''} onChange={(x) => onChange({ ...value, ...(x === '' ? {} : { peek: x }) })}
          options={rivals.map((r) => ({ value: r, text: names[r] ?? r }))} />
      )}
      {hasPerk(G, me, 'bold') && cards.map(({ i, text }) => (
        <label key={i} className="eg-check">
          <input type="checkbox" checked={value.influence.includes(i)}
            onChange={(e) => onChange({ ...value, influence: e.target.checked ? [...value.influence, i] : value.influence.filter((x) => x !== i) })} /> {t('fSway', { card: text })}
        </label>
      ))}
    </>
  );
};
