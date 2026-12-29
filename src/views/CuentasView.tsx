import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Handshake, Plus, Repeat2 } from 'lucide-react';
import {
  calcFixedRemain,
  fixedAppliesToMonth,
  fixedPenAmount,
  getDueStatus,
  getDuplicateFixedIds,
  getFxRate,
  getMonthTx,
  isDebtSettledInMonth,
  isDebtVisibleInMonth,
  isRealFlow,
} from '../lib/calculations';
import { getCat, MONTHS } from '../lib/constants';
import { clampDueDay, diffDays, fdShort, monthKey, parseLocalDate, todayDate } from '../lib/dates';
import { numVal, round2 } from '../lib/format';
import { primaryInteractiveProps, TAP_PRIMARY } from '../lib/motion';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { AmountDisplay } from '../components/ui/AmountDisplay';
import { EmptyState } from '../components/ui/EmptyState';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import type { Debt, FinanceState, FixedExpense } from '../types/finance';

interface CuentasViewProps {
  state: FinanceState;
  monthDate: Date;
  busy: boolean;
  onNewFixed: () => void;
  onEditFixed: (f: FixedExpense) => void;
  onDeleteFixed: (id: string) => void;
  onMarkFixedPaid: (id: string) => void;
  onNewDebt: () => void;
  onEditDebt: (d: Debt) => void;
  onDeleteDebt: (id: string) => void;
  onToggleDebt: (id: string, settled: boolean) => void;
}

export function CuentasView({
  state,
  monthDate,
  busy,
  onNewFixed,
  onEditFixed,
  onDeleteFixed,
  onMarkFixedPaid,
  onNewDebt,
  onEditDebt,
  onDeleteDebt,
  onToggleDebt,
}: CuentasViewProps) {
  const { fmtCurrency } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const [seg, setSeg] = useState<'fijos' | 'deudas'>('fijos');
  const mKey = monthKey(monthDate);
  const y = monthDate.getFullYear();
  const m = monthDate.getMonth();
  const fx = getFxRate(state);

  const monthTx = useMemo(() => getMonthTx(state.transactions, monthDate), [state.transactions, monthDate]);
  const paidFixedIds = useMemo(
    () => new Set(monthTx.filter((t) => isRealFlow(t) && t.type === 'out' && t.fixedId).map((t) => t.fixedId as string)),
    [monthTx]
  );

  const activeFixed = useMemo(
    () =>
      state.fixedExpenses
        .filter((f) => f.active !== false && fixedAppliesToMonth(f, mKey))
        .sort((a, b) => (a.dueDay ?? 99) - (b.dueDay ?? 99)),
    [state.fixedExpenses, mKey]
  );
  const dupFixedIds = useMemo(() => getDuplicateFixedIds(activeFixed), [activeFixed]);
  const fixedTotal = useMemo(
    () => round2(activeFixed.reduce((a, f) => a + fixedPenAmount(f, fx), 0)),
    [activeFixed, fx]
  );
  const fixedPending = useMemo(
    () => round2(activeFixed.filter((f) => !paidFixedIds.has(f.id)).reduce((a, f) => a + fixedPenAmount(f, fx), 0)),
    [activeFixed, paidFixedIds, fx]
  );

  const visibleDebts = useMemo(
    () =>
      state.debts
        .filter((d) => isDebtVisibleInMonth(d, mKey))
        .sort((a, b) => (isDebtSettledInMonth(a, mKey) ? 1 : 0) - (isDebtSettledInMonth(b, mKey) ? 1 : 0)),
    [state.debts, mKey]
  );
  const activeDebts = visibleDebts.filter((d) => !isDebtSettledInMonth(d, mKey));
  const oweTotal = round2(activeDebts.filter((d) => d.direction === 'owe').reduce((a, d) => a + numVal(d.amount), 0));
  const owedTotal = round2(activeDebts.filter((d) => d.direction === 'owed').reduce((a, d) => a + numVal(d.amount), 0));

  const today = todayDate();

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-eyebrow">Compromisos del mes</div>
          <h1 className="view-title">Fijos y deudas</h1>
        </div>
        <SegmentedControl<'fijos' | 'deudas'>
          layoutId="cuentas-seg"
          value={seg}
          onChange={setSeg}
          options={[
            { value: 'fijos', label: 'Gastos fijos' },
            { value: 'deudas', label: 'Deudas' },
          ]}
        />
      </div>

      {seg === 'fijos' ? (
        <>
          <div className="sum-strip">
            <SpotlightCard className="sum-box">
              <div className="k">Total fijo del mes</div>
              <div className="v"><AmountDisplay value={fixedTotal} /></div>
            </SpotlightCard>
            <SpotlightCard className="sum-box">
              <div className="k">Pendiente este mes</div>
              <div className="v" style={{ color: fixedPending > 0 ? 'var(--amber-ink)' : 'var(--green-ink)' }}>
                <AmountDisplay value={fixedPending} />
              </div>
            </SpotlightCard>
          </div>

          <div className="card-head" style={{ marginBottom: 10 }}>
            <div className="card-title">Tus gastos fijos</div>
            <motion.button
              type="button"
              className="btn green inline"
              onClick={onNewFixed}
              {...primaryInteractiveProps(prefersReducedMotion)}
            >
              <Plus size={14} /> Agregar
            </motion.button>
          </div>

          {activeFixed.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={Repeat2}
                title="Sin gastos fijos vigentes"
                description="Registra tus suscripciones, servicios recurrentes o compras en cuotas para controlar vencimientos."
                actionLabel="+ Agregar gasto fijo"
                actionVariant="green"
                onAction={onNewFixed}
              />
            </div>
          ) : (
            <div className="li-grid">
              {activeFixed.map((f) => {
                const cat = getCat(f.category);
                const paid = paidFixedIds.has(f.id);
                const clamped = f.dueDay ? clampDueDay(y, m, f.dueDay) : null;
                const dueDateObj = clamped ? new Date(y, m, clamped) : null;
                const penAmt = fixedPenAmount(f, fx);
                const dueStatus = paid ? null : getDueStatus(dueDateObj, mKey);
                const remain = calcFixedRemain(f, mKey, paid);
                const isDup = dupFixedIds.has(f.id);
                const fCur = f.currency === 'USD' ? 'USD' : 'PEN';

                return (
                  <SpotlightCard key={f.id} className="li-card">
                    <div className="li-top">
                      <div className="cat-icon" style={{ background: `${cat.color}1e` }}>{cat.icon}</div>
                      <div className="li-body">
                        <div className="li-name">
                          <span>{f.name}</span>
                          {remain !== null && (
                            <span className={`tag num ${remain === 0 && paid ? 'ok' : ''}`}>
                              {remain === 0 && paid
                                ? '✓ Última cuota'
                                : `${remain} ${remain === 1 ? 'pago rest.' : 'pagos rest.'}`}
                            </span>
                          )}
                          {f.installment && (
                            !f.installment.withInterest || !f.installment.tea || f.installment.tea <= 0 ? (
                              <span className="tag ok">Sin int.</span>
                            ) : (
                              <span className="tag fixed num">TEA {Number(f.installment.tea.toFixed(1))}%</span>
                            )
                          )}
                          {isDup && <span className="tag soon">Posible duplicado</span>}
                        </div>
                        <div className="li-sub num">
                          {cat.name}
                          {clamped ? ` · Vence el ${clamped} de ${MONTHS[m].substring(0, 3)}.` : ''}
                          {f.currency === 'USD' && f.origAmount ? ` · ${fmtCurrency(f.origAmount, 'USD')}` : ''}
                          {f.installment && ` · Compra ${fmtCurrency(f.installment.principal, fCur)}`}
                          {f.installment && f.installment.totalInterest > 0
                            ? ` · Total ${fmtCurrency(f.installment.totalPayable, fCur)}`
                            : ''}
                        </div>
                      </div>
                      <div>
                        <div className="li-amt"><AmountDisplay value={penAmt} /></div>
                        <div className="li-status">
                          {paid ? (
                            <span className="st-paid">✓ Pagado</span>
                          ) : dueStatus?.level === 'overdue' ? (
                            <span className="st-over">{dueStatus.label}</span>
                          ) : dueStatus?.level === 'soon' ? (
                            <span className="st-pending">{dueStatus.label}</span>
                          ) : (
                            <span className="st-pending">Pendiente</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="li-actions">
                      {!paid && (
                        <motion.button
                          type="button"
                          className="primary"
                          disabled={busy}
                          whileTap={prefersReducedMotion || busy ? undefined : TAP_PRIMARY}
                          onClick={() => onMarkFixedPaid(f.id)}
                        >
                          Marcar pagado
                        </motion.button>
                      )}
                      <button type="button" onClick={() => onEditFixed(f)}>Editar</button>
                      <button type="button" className="del" onClick={() => onDeleteFixed(f.id)}>Borrar</button>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="sum-strip">
            <SpotlightCard className="sum-box">
              <div className="k">Yo debo</div>
              <div className="v" style={{ color: 'var(--clay-ink)' }}><AmountDisplay value={oweTotal} /></div>
            </SpotlightCard>
            <SpotlightCard className="sum-box">
              <div className="k">Me deben</div>
              <div className="v" style={{ color: 'var(--green-ink)' }}><AmountDisplay value={owedTotal} /></div>
            </SpotlightCard>
          </div>

          <div className="card-head" style={{ marginBottom: 10 }}>
            <div className="card-title">Registro de deudas</div>
            <motion.button
              type="button"
              className="btn green inline"
              onClick={onNewDebt}
              {...primaryInteractiveProps(prefersReducedMotion)}
            >
              <Plus size={14} /> Agregar
            </motion.button>
          </div>

          {visibleDebts.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={Handshake}
                title="Sin deudas en este mes"
                description="Lleva el control de lo que debes o te deben con recordatorios de vencimiento."
                actionLabel="+ Registrar deuda"
                actionVariant="green"
                onAction={onNewDebt}
              />
            </div>
          ) : (
            <div className="li-grid">
              {visibleDebts.map((d) => {
                const isOwe = d.direction === 'owe';
                const color = isOwe ? 'var(--clay-ink)' : 'var(--green-ink)';
                const settledInMonth = isDebtSettledInMonth(d, mKey);
                const settledLater = Boolean(d.settled && !settledInMonth);
                const dd = d.dueDate ? parseLocalDate(d.dueDate) : null;
                const diff = dd ? diffDays(dd, today) : null;
                const over = !settledInMonth && !settledLater && isOwe && diff !== null && diff < 0;

                return (
                  <SpotlightCard key={d.id} className={`li-card ${settledInMonth ? 'settled' : ''}`}>
                    <div className="li-top">
                      <div className="cat-icon" style={{ background: isOwe ? 'var(--clay-soft)' : 'var(--green-soft)' }}>
                        {isOwe ? '⬆️' : '⬇️'}
                      </div>
                      <div className="li-body">
                        <div className="li-name">
                          <span>{d.person}</span>
                          {d.currency === 'USD' && d.origAmount && (
                            <span className="tag usd num">{fmtCurrency(d.origAmount, 'USD')}</span>
                          )}
                        </div>
                        <div className="li-sub">
                          {isOwe ? 'Le debes' : 'Te debe'}
                          {d.note ? ` · ${d.note}` : ''}
                        </div>
                      </div>
                      <div>
                        <div className="li-amt" style={{ color }}><AmountDisplay value={d.amount} /></div>
                        <div className="li-status num">
                          {settledInMonth ? (
                            <span className="st-paid">✓ Saldada</span>
                          ) : over ? (
                            <span className="st-over">Vencida ({Math.abs(diff!)} d)</span>
                          ) : dd && diff === 0 ? (
                            <span className="st-pending">Vence hoy</span>
                          ) : settledLater ? (
                            <span className="li-sub">Saldada en {d.settledMonth}</span>
                          ) : d.dueDate ? (
                            <span className="st-pending">Vence {fdShort(d.dueDate)}</span>
                          ) : (
                            <span className="li-sub">Sin fecha</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="li-actions">
                      {d.settled ? (
                        <button type="button" disabled={busy} onClick={() => onToggleDebt(d.id, false)}>Reabrir</button>
                      ) : (
                        <>
                          <motion.button
                            type="button"
                            className="primary"
                            disabled={busy}
                            whileTap={prefersReducedMotion || busy ? undefined : TAP_PRIMARY}
                            onClick={() => onToggleDebt(d.id, true)}
                          >
                            Marcar saldada
                          </motion.button>
                          <button type="button" onClick={() => onEditDebt(d)}>Editar</button>
                        </>
                      )}
                      <button type="button" className="del" onClick={() => onDeleteDebt(d.id)}>Borrar</button>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
