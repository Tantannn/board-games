import { useRef, type ReactNode } from 'react';
import {
  COMPLETE_PAYOUT, INCOMPLETE_PAYOUT, NIGHTS, SCHEDULES, START_COINS, STALL_DEFS,
  VENDOR_TYPES, vendorCopies, type VendorType,
} from '../constants';
import { VendorIcon } from '../cards/VendorIcon';
import { t } from '../messages';
import { Button } from '@/ui';

const STEPS = [
  { icon: '🃏', name: 'rules.step.claim', text: 'rules.step.claim.d' },
  { icon: '🎴', name: 'rules.step.draw', text: 'rules.step.draw.d' },
  { icon: '🤝', name: 'rules.step.trade', text: 'rules.step.trade.d' },
  { icon: '🏗️', name: 'rules.step.place', text: 'rules.step.place.d' },
  { icon: '💰', name: 'rules.step.earn', text: 'rules.step.earn.d' },
] as const;

const CHAIN_RULES = ['rules.chain.1', 'rules.chain.2', 'rules.chain.3', 'rules.chain.4'] as const;
const SIZES = [1, 2, 3, 4, 5, 6] as const;
const MAXES = [3, 4, 5, 6] as const;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="nm-rules-sec">
    <h3>{title}</h3>
    {children}
  </section>
);

const typesWithMax = (max: number): VendorType[] => VENDOR_TYPES.filter((v) => STALL_DEFS.some((d) => d.id === v && d.max === max));

const cell = (n: number): string => (n > 0 ? String(n) : '–');

// Native <dialog>: modal focus trap, Esc to close, focus returns to the opener.
export const RulesDialog = () => {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Button onClick={() => ref.current?.showModal()}>📖 {t('rules')}</Button>
      <dialog ref={ref} className="nm-dialog nm-rules-dialog" aria-labelledby="nm-rules-title">
        <h2 id="nm-rules-title">{t('rules.title')}</h2>
        <p>🏆 {t('rules.goal', { nights: NIGHTS, coins: START_COINS })}</p>

        <Section title={t('rules.h.night')}>
          <ol className="nm-steps">
            {STEPS.map((s) => (
              <li key={s.name} className="nm-step">
                <span className="nm-step-icon" aria-hidden="true">{s.icon}</span>
                <strong>{t(s.name)}</strong>
                <span className="nm-muted">{t(s.text)}</span>
              </li>
            ))}
          </ol>
          <p className="nm-muted">{t('rules.h.schedule')}</p>
          <table className="nm-sets">
            <tbody>
              {Object.entries(SCHEDULES).map(([players, nights]) => (
                <tr key={players}>
                  <th scope="row">{t('rules.players', { n: players })}</th>
                  {nights.map((s, i) => (
                    <td key={i}>{s.deal}→{s.keep} · {s.tiles}🎴</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title={t('rules.h.chain')}>
          <ul className="nm-rules-list">
            {CHAIN_RULES.map((k, i) => <li key={k}><span aria-hidden="true">{['🔗', '🚫', '🧩', '✂️'][i]}</span> {t(k)}</li>)}
          </ul>
        </Section>

        <Section title={t('rules.h.pay')}>
          <table className="nm-sets">
            <thead>
              <tr><th>{t('rules.size')}</th><th>{t('rules.incomplete')}</th><th>{t('rules.complete')}</th></tr>
            </thead>
            <tbody>
              {SIZES.map((n) => (
                <tr key={n}>
                  <th scope="row">{n}</th>
                  <td>{cell(INCOMPLETE_PAYOUT[n] ?? 0)}</td>
                  <td>{cell(COMPLETE_PAYOUT[n] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title={t('rules.h.types')}>
          <table className="nm-sets">
            <tbody>
              {MAXES.map((max) => (
                <tr key={max}>
                  <th scope="row">{t('rules.max', { n: max })}</th>
                  <td>
                    {typesWithMax(max).map((v) => (
                      <span key={v} className="nm-type-chip" title={`${t(`vendor.${v}`)} ×${vendorCopies(v)}`}>
                        <VendorIcon vendor={v} /> {t(`vendor.${v}`)}
                      </span>
                    ))}
                  </td>
                  <td className="nm-muted">×{vendorCopies(typesWithMax(max)[0] ?? 'boba')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title={t('rules.h.trade')}>
          <ul className="nm-rules-list">
            <li><span aria-hidden="true">🔁</span> {t('rules.trade.1')}</li>
            <li><span aria-hidden="true">⚡</span> {t('rules.trade.2')}</li>
          </ul>
        </Section>

        <Section title={t('rules.h.win')}>
          <p>🥇 {t('rules.win.1', { nights: NIGHTS })}</p>
        </Section>

        <form method="dialog">
          <Button variant="primary" type="submit">{t('close')}</Button>
        </form>
      </dialog>
    </>
  );
};
