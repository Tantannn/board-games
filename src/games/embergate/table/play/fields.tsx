import { Select } from '@/ui';
import { t, nameOf } from '../../messages';
import type { EmbergateView } from '../../types';
import type { Option } from './actionChoices';

export interface FormProps {
  readonly G: EmbergateView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly picked: readonly string[];
  readonly run: (params: unknown) => void;
}

export const optLabel = (o: Option, names: Readonly<Record<string, string>>, G: EmbergateView): string => {
  const b = G.blds[o.sys]?.[o.idx];
  const what = b ? t(`bld.${b.kind}`) : '';
  return `${nameOf('sys', o.sys)} · ${what} · ${names[b?.owner ?? ''] ?? ''}${b?.dmg ? ` (${t('damaged')})` : ''}`;
};

export const OptionSelect = ({ value, onChange, options, label, none }: {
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

export const split = (v: string): { sys: string; idx: number } => {
  const [sys = '', idx = '0'] = v.split(':');
  return { sys, idx: Number(idx) };
};
