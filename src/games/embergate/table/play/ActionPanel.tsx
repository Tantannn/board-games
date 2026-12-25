import { useState } from 'react';
import { Button, Select } from '@/ui';
import { SUIT_ACTIONS, type ActionKind, type Res } from '../../constants';
import { t, nameOf } from '../../messages';
import type { EmbergateMoves, EmbergateView } from '../../types';
import { armOptions, payOptions, type PayOption } from './actionChoices';
import { AbilityPanel } from './AbilityPanel';
import { FORMS } from './ActionForms';
import { SpareTokens } from './SpareTokens';

interface ActionPanelProps {
  readonly G: EmbergateView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly moves: EmbergateMoves;
  readonly picked: readonly string[];
  readonly onClear: () => void;
}

const payLabel = (p: PayOption): string => {
  if (p.as === null) return t('payPip');
  if (p.with === p.as) return t('payToken', { res: nameOf('res', p.as) });
  return t('payLoyal', { res: nameOf('res', p.with ?? p.as), as: nameOf('res', p.as) });
};

/** The most tokens one action hands over (Elder Broker's Prelude). */
const MAX_GAIN = 3;
const ALL_KINDS: readonly ActionKind[] = ['tax', 'build', 'repair', 'move', 'battle', 'influence', 'secure'];

export const ActionPanel = ({ G, me, names, moves, picked, onClear }: ActionPanelProps) => {
  const [kind, setKind] = useState<ActionKind>('build');
  const [payKey, setPayKey] = useState('pip');

  const turn = G.turn;
  if (G.phase !== 'act' || G.actor !== me || !turn) return null;

  const pays = payOptions(G, me, kind);
  const pay = pays.find((p) => p.value === payKey) ?? pays[0];
  const Form = FORMS[kind];
  const allowed = SUIT_ACTIONS[turn.suit] as readonly ActionKind[];

  const run = (params: unknown) => {
    if (!pay) return;
    if (pay.as === null) moves.act(kind, params);
    else moves.act(kind, params, { as: pay.as as Res, ...(pay.with && pay.with !== pay.as ? { with: pay.with } : {}) });
    onClear();
  };

  return (
    <section className="tb-panel eg-actions" aria-label={t('doIt')}>
      <h3>{t(`suit.${turn.suit}`)} · {t(`mode.${turn.mode}`)} · {t('pipsLeft', { n: turn.pips })}</h3>
      <div className="eg-row" role="tablist" data-hint="kind">
        {ALL_KINDS.map((k) => (
          <Button key={k} size="sm" variant={k === kind ? 'primary' : 'secondary'} aria-pressed={k === kind}
            title={t(`act.${k}.hint`)} onClick={() => setKind(k)}>
            {t(`act.${k}`)}{allowed.includes(k) ? '' : ' ✦'}
          </Button>
        ))}
      </div>
      <p className="tb-muted">{t(`act.${kind}.hint`)}</p>
      <div className="eg-form">
        <label className="eg-field">{t('payWith')}{' '}
          <Select value={pay?.value ?? ''} onChange={(e) => setPayKey(e.target.value)}>
            {pays.length === 0 && <option value="">—</option>}
            {pays.map((p) => (
              <option key={p.value} value={p.value}>
                {payLabel(p)}
              </option>
            ))}
          </Select>
        </label>
        {pay && <Form G={G} me={me} names={names} picked={picked} run={run} />}
        {picked.length > 0 && <Button size="sm" onClick={onClear}>{t('clear')} ({picked.map((s) => nameOf('sys', s)).join(', ')})</Button>}
      </div>
      {kind === 'battle' && armOptions(G, me).map((r) => (
        <Button key={r} size="sm" onClick={() => moves.arm(r)}>{t('armWith', { res: nameOf('res', r) })}</Button>
      ))}
      <SpareTokens G={G} me={me} gains={MAX_GAIN} moves={moves} />
      <AbilityPanel G={G} me={me} names={names} picked={picked} run={run} use={moves.ability} />
      <Button variant="primary" data-hint="endTurn" onClick={() => { moves.endTurn(); onClear(); }}>{t('endTurn')}</Button>
    </section>
  );
};
