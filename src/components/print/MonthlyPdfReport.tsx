import { useMemo } from 'react';
import {
  calcMonthSummary,
  fixedAppliesToMonth,
  fixedPenAmount,
  formatInstallmentTag,
  getCategoryBreakdown,
  getFxRate,
  getMonthTx,
  isRealFlow,
} from '../../lib/calculations';
import { getCat, getMethod } from '../../lib/constants';
import { fdShort, formatMonthFull, monthKey } from '../../lib/dates';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import type { FinanceState } from '../../types/finance';

interface MonthlyPdfReportProps {
  state: FinanceState;
  monthDate: Date;
  userName?: string | null;
}

export function MonthlyPdfReport({ state, monthDate, userName }: MonthlyPdfReportProps) {
  const { fmtCurrency, privacyMode } = useAppPreferences();
  const mKey = monthKey(monthDate);
  const fx = getFxRate(state);

  const summary = useMemo(() => calcMonthSummary(state, monthDate), [state, monthDate]);
  const monthTx = useMemo(
    () =>
      [...getMonthTx(state.transactions, monthDate)].sort(
        (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
      ),
    [state.transactions, monthDate]
  );
  const categories = useMemo(
    () => getCategoryBreakdown(monthTx, summary.monthExpense),
    [monthTx, summary.monthExpense]
  );
  const activeFixed = useMemo(
    () =>
      state.fixedExpenses
        .filter((f) => f.active !== false && fixedAppliesToMonth(f, mKey))
        .sort((a, b) => (a.dueDay ?? 99) - (b.dueDay ?? 99)),
    [state.fixedExpenses, mKey]
  );
  const paidFixedIds = useMemo(
    () =>
      new Set(
        monthTx
          .filter((t) => isRealFlow(t) && t.type === 'out' && t.fixedId)
          .map((t) => t.fixedId as string)
      ),
    [monthTx]
  );

  const emittedAt = new Intl.DateTimeFormat('es-PE', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date());

  return (
    <article className="print-report" aria-hidden="true">
      <header className="pr-header">
        <div className="pr-brand">
          <img src="/icon.png" alt="Mis Finanzas" />
          <div>
            <div className="pr-brand-title">Mis Finanzas</div>
            <div className="pr-brand-sub">
              Reporte financiero mensual{userName ? ` · ${userName}` : ''}
              {privacyMode ? ' · Modo privacidad activo' : ''}
            </div>
          </div>
        </div>
        <div className="pr-period">
          <div className="pr-period-label">Periodo</div>
          <div className="pr-period-value">{formatMonthFull(monthDate)}</div>
        </div>
      </header>

      <section className="pr-kpis">
        <div className="pr-kpi">
          <div className="pr-kpi-k">Balance del mes</div>
          <div className={`pr-kpi-v ${summary.monthBalance >= 0 ? 'pos' : 'neg'}`}>
            {summary.monthBalance < 0 && !privacyMode ? '− ' : ''}
            {fmtCurrency(Math.abs(summary.monthBalance))}
          </div>
          <div className="pr-kpi-sub">Tasa ahorro: {summary.monthIncome > 0 ? `${summary.savePct}%` : '0%'}</div>
        </div>
        <div className="pr-kpi">
          <div className="pr-kpi-k">Ingresos</div>
          <div className="pr-kpi-v pos">{fmtCurrency(summary.monthIncome)}</div>
          <div className="pr-kpi-sub">Flujo real del mes</div>
        </div>
        <div className="pr-kpi">
          <div className="pr-kpi-k">Egresos</div>
          <div className="pr-kpi-v neg">{fmtCurrency(summary.monthExpense)}</div>
          <div className="pr-kpi-sub">Fijos pagados: {fmtCurrency(summary.fixedPaid)}</div>
        </div>
        <div className="pr-kpi">
          <div className="pr-kpi-k">Acumulado histórico</div>
          <div className="pr-kpi-v">
            {summary.historicalCumulative < 0 && !privacyMode ? '− ' : ''}
            {fmtCurrency(Math.abs(summary.historicalCumulative))}
          </div>
          <div className="pr-kpi-sub">T. Crédito pend.: {fmtCurrency(summary.creditPending)}</div>
        </div>
      </section>

      <section className="pr-section">
        <h2 className="pr-section-title">Desglose de gastos por categoría</h2>
        {categories.length === 0 ? (
          <p className="pr-empty">No se registraron egresos en este periodo.</p>
        ) : (
          <table className="pr-table">
            <thead>
              <tr>
                <th>Categoría</th>
                <th className="num">Participación</th>
                <th className="num">Monto (PEN)</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.categoryId}>
                  <td>{c.icon} {c.name}</td>
                  <td className="num">{c.pct}%</td>
                  <td className="num">{fmtCurrency(c.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="pr-section">
        <h2 className="pr-section-title">Gastos fijos y cuotas vigentes</h2>
        {activeFixed.length === 0 ? (
          <p className="pr-empty">Sin gastos fijos vigentes para este mes.</p>
        ) : (
          <table className="pr-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Categoría</th>
                <th>Detalle</th>
                <th>Estado</th>
                <th className="num">Monto (PEN)</th>
              </tr>
            </thead>
            <tbody>
              {activeFixed.map((f) => {
                const paid = paidFixedIds.has(f.id);
                const note = f.installment || (f.termMonths && f.startMonth) ? formatInstallmentTag(f, mKey) : 'Recurrente';
                return (
                  <tr key={f.id}>
                    <td>{f.name}</td>
                    <td>{getCat(f.category).name}</td>
                    <td>{note ?? 'Recurrente'}</td>
                    <td>{paid ? 'Pagado' : 'Pendiente'}</td>
                    <td className="num">{fmtCurrency(fixedPenAmount(f, fx))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <section className="pr-section">
        <h2 className="pr-section-title">Detalle de movimientos ({monthTx.length})</h2>
        {monthTx.length === 0 ? (
          <p className="pr-empty">No hay movimientos registrados en este mes.</p>
        ) : (
          <table className="pr-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Descripción</th>
                <th>Categoría</th>
                <th>Método</th>
                <th className="num">Monto</th>
              </tr>
            </thead>
            <tbody>
              {monthTx.map((t) => {
                const cls = t.isCardPayment ? '' : t.type === 'in' ? 'in' : 'out';
                const catName = t.isCardPayment ? 'Pago tarjeta' : getCat(t.category).name;
                const methodName = t.method ? getMethod(t.method).name : '—';
                const prefix = t.isCardPayment ? '' : t.type === 'in' ? '+ ' : '− ';
                return (
                  <tr key={t.id} className={cls}>
                    <td>{fdShort(t.date)}</td>
                    <td>{t.description || catName}</td>
                    <td>{catName}</td>
                    <td>{methodName}</td>
                    <td className="num amt">
                      {privacyMode ? fmtCurrency(t.amount) : `${prefix}${fmtCurrency(t.amount)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <footer className="pr-footer">
        <span>Emitido el {emittedAt}</span>
        <span>Mis Finanzas v3 · Reporte editorial mensual</span>
      </footer>
    </article>
  );
}
