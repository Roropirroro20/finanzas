import { useMemo } from 'react';
import {
  calcMonthSummary,
  fixedAppliesToMonth,
  fixedPenAmount,
  formatInstallmentTag,
  getCategoryBreakdown,
  getDueStatus,
  getFxRate,
  getMonthTx,
  isRealFlow,
} from '../../lib/calculations';
import { getCat, getMethod } from '../../lib/constants';
import { clampDueDay, fdShort, formatMonthFull, monthKey } from '../../lib/dates';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import type { FinanceState } from '../../types/finance';

interface MonthlyPdfReportProps {
  state: FinanceState;
  monthDate: Date;
  userName?: string | null;
}

const RATIO_VIEW_W = 600;
const CAT_BAR_VIEW_W = 220;

export function MonthlyPdfReport({ state, monthDate, userName }: MonthlyPdfReportProps) {
  const { fmtCurrency, privacyMode } = useAppPreferences();
  const mKey = monthKey(monthDate);
  const year = monthDate.getFullYear();
  const monthIdx = monthDate.getMonth();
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

  const balanceStatus =
    summary.monthBalance > 0
      ? { label: 'Superávit', tone: 'surplus' }
      : summary.monthBalance < 0
        ? { label: 'Déficit', tone: 'deficit' }
        : { label: 'Balance en cero', tone: 'zero' };

  const totalFlow = summary.monthIncome + summary.monthExpense;
  const incPct =
    totalFlow <= 0
      ? 0
      : summary.monthExpense <= 0
        ? 100
        : summary.monthIncome <= 0
          ? 0
          : Math.round((summary.monthIncome / totalFlow) * 100);
  const expPct = totalFlow > 0 ? 100 - incPct : 0;

  // Segment widths for inline SVG proportion bar (keep tiny non-zero slices visible)
  let incBarW = 0;
  let expBarW = 0;
  if (totalFlow > 0) {
    if (summary.monthIncome > 0 && summary.monthExpense > 0) {
      const gap = 2;
      const avail = RATIO_VIEW_W - gap;
      const rawInc = (summary.monthIncome / totalFlow) * avail;
      incBarW = Math.max(10, Math.min(avail - 10, rawInc));
      expBarW = avail - incBarW;
    } else if (summary.monthIncome > 0) {
      incBarW = RATIO_VIEW_W;
    } else {
      expBarW = RATIO_VIEW_W;
    }
  }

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
        <div className="pr-header-right">
          <div className="pr-period">
            <div className="pr-period-label">Periodo</div>
            <div className="pr-period-value">{formatMonthFull(monthDate)}</div>
          </div>
          <span className={`pr-status-badge ${balanceStatus.tone}`}>
            {balanceStatus.label}
          </span>
        </div>
      </header>

      <section className="pr-kpis">
        <div className={`pr-kpi kpi-balance ${summary.monthBalance < 0 ? 'is-deficit' : ''}`}>
          <div className="pr-kpi-k">Balance del mes</div>
          <div className={`pr-kpi-v ${summary.monthBalance >= 0 ? 'pos' : 'neg'}`}>
            {summary.monthBalance < 0 && !privacyMode ? '− ' : ''}
            {fmtCurrency(Math.abs(summary.monthBalance))}
          </div>
          <div className="pr-kpi-sub">
            Tasa de ahorro: {summary.monthIncome > 0 ? `${summary.savePct}%` : '0%'}
          </div>
        </div>
        <div className="pr-kpi kpi-income">
          <div className="pr-kpi-k">Ingresos</div>
          <div className="pr-kpi-v pos">{fmtCurrency(summary.monthIncome)}</div>
          <div className="pr-kpi-sub">Flujo real del periodo</div>
        </div>
        <div className="pr-kpi kpi-expense">
          <div className="pr-kpi-k">Egresos</div>
          <div className="pr-kpi-v neg">{fmtCurrency(summary.monthExpense)}</div>
          <div className="pr-kpi-sub">Fijos pagados: {fmtCurrency(summary.fixedPaid)}</div>
        </div>
        <div className="pr-kpi kpi-cumulative">
          <div className="pr-kpi-k">Acumulado histórico</div>
          <div className="pr-kpi-v">
            {summary.historicalCumulative < 0 && !privacyMode ? '− ' : ''}
            {fmtCurrency(Math.abs(summary.historicalCumulative))}
          </div>
          <div className="pr-kpi-sub">T. Crédito pend.: {fmtCurrency(summary.creditPending)}</div>
        </div>
      </section>

      <section className="pr-ratio-card">
        <div className="pr-ratio-head">
          <span className="pr-ratio-title">Proporción Ingresos vs Egresos</span>
          <span className="pr-ratio-meta">
            {totalFlow > 0
              ? `Ingresos ${incPct}% · Egresos ${expPct}%`
              : 'Sin flujo registrado'}
          </span>
        </div>

        <svg
          className="pr-ratio-svg"
          viewBox={`0 0 ${RATIO_VIEW_W} 14`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Proporción ingresos vs egresos"
        >
          <rect x="0" y="0" width={RATIO_VIEW_W} height="14" rx="7" fill="#E8EDE8" />
          {incBarW > 0 && (
            <rect
              x="0"
              y="0"
              width={incBarW}
              height="14"
              rx={expBarW > 0 ? 4 : 7}
              fill="#147F57"
            />
          )}
          {expBarW > 0 && (
            <rect
              x={incBarW > 0 ? incBarW + 2 : 0}
              y="0"
              width={expBarW}
              height="14"
              rx={incBarW > 0 ? 4 : 7}
              fill="#C24D30"
            />
          )}
        </svg>

        <div className="pr-ratio-legend">
          <div className="pr-ratio-items">
            <span className="pr-ratio-item">
              <span className="pr-dot inc" />
              Ingresos: <strong>{fmtCurrency(summary.monthIncome)}</strong>
            </span>
            <span className="pr-ratio-item">
              <span className="pr-dot exp" />
              Egresos: <strong>{fmtCurrency(summary.monthExpense)}</strong>
            </span>
          </div>
          <span className={`pr-ratio-net ${summary.monthBalance >= 0 ? 'pos' : 'neg'}`}>
            Diferencia:{' '}
            {summary.monthBalance < 0 && !privacyMode ? '− ' : summary.monthBalance > 0 && !privacyMode ? '+ ' : ''}
            {fmtCurrency(Math.abs(summary.monthBalance))}
          </span>
        </div>
      </section>

      <section className="pr-section">
        <div className="pr-section-head">
          <h2 className="pr-section-title">Desglose de gastos por categoría</h2>
          {categories.length > 0 && (
            <span className="pr-section-count">{categories.length} categorías</span>
          )}
        </div>
        {categories.length === 0 ? (
          <div className="pr-empty-box">No se registraron egresos en este periodo.</div>
        ) : (
          <div className="pr-cat-list">
            {categories.map((c) => {
              const barW = Math.max(4, Math.round((Math.min(100, c.pct) / 100) * CAT_BAR_VIEW_W));
              return (
                <div key={c.categoryId} className="pr-cat-row">
                  <div className="pr-cat-name">
                    <span className="pr-cat-dot" style={{ backgroundColor: c.color }} />
                    <span className="pr-cat-ic">{c.icon}</span>
                    <span>{c.name}</span>
                  </div>
                  <div className="pr-cat-bar-wrap">
                    <svg
                      className="pr-cat-bar"
                      viewBox={`0 0 ${CAT_BAR_VIEW_W} 9`}
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <rect x="0" y="0" width={CAT_BAR_VIEW_W} height="9" rx="4.5" fill="#EAEFEA" />
                      <rect x="0" y="0" width={barW} height="9" rx="4.5" fill={c.color} />
                    </svg>
                  </div>
                  <div className="pr-cat-pct num">{c.pct}%</div>
                  <div className="pr-cat-amt num">{fmtCurrency(c.amount)}</div>
                </div>
              );
            })}
            <div className="pr-cat-total">
              <span>Total de egresos del mes</span>
              <span className="num">{fmtCurrency(summary.monthExpense)}</span>
            </div>
          </div>
        )}
      </section>

      <section className="pr-section">
        <div className="pr-section-head">
          <h2 className="pr-section-title">Gastos fijos y cuotas vigentes</h2>
          {activeFixed.length > 0 && (
            <span className="pr-section-count">{activeFixed.length} registros</span>
          )}
        </div>
        {activeFixed.length === 0 ? (
          <div className="pr-empty-box">Sin gastos fijos vigentes para este mes.</div>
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
                const dueDateObj = f.dueDay ? new Date(year, monthIdx, clampDueDay(year, monthIdx, f.dueDay)) : null;
                const status = paid
                  ? { label: 'Pagado', cls: 'paid' }
                  : getDueStatus(dueDateObj, mKey).level === 'overdue'
                    ? { label: 'Vencido', cls: 'overdue' }
                    : { label: 'Pendiente', cls: 'pending' };
                const instNote = f.installment || (f.termMonths && f.startMonth) ? formatInstallmentTag(f, mKey) : null;
                const detail = instNote ?? (f.dueDay ? `Día ${clampDueDay(year, monthIdx, f.dueDay)} · Recurrente` : 'Recurrente');

                return (
                  <tr key={f.id}>
                    <td className="pr-strong">{f.name}</td>
                    <td>{getCat(f.category).name}</td>
                    <td className="pr-muted">{detail}</td>
                    <td>
                      <span className={`pr-badge ${status.cls}`}>{status.label}</span>
                    </td>
                    <td className="num">{fmtCurrency(fixedPenAmount(f, fx))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <section className="pr-section">
        <div className="pr-section-head">
          <h2 className="pr-section-title">Detalle de movimientos ({monthTx.length})</h2>
        </div>
        {monthTx.length === 0 ? (
          <div className="pr-empty-box">No hay movimientos registrados en este mes.</div>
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
                const cls = t.isCardPayment ? 'card-pay' : t.type === 'in' ? 'in' : 'out';
                const catName = t.isCardPayment ? 'Pago tarjeta' : getCat(t.category).name;
                const methodName = t.method ? getMethod(t.method).name : '—';
                const prefix = t.isCardPayment ? '' : t.type === 'in' ? '+ ' : '− ';
                return (
                  <tr key={t.id} className={cls}>
                    <td className="pr-date num">{fdShort(t.date)}</td>
                    <td className="pr-strong">{t.description || catName}</td>
                    <td>{catName}</td>
                    <td className="pr-muted">{methodName}</td>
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
        <span>Mis Finanzas · Diseñado por Rodrigo Mendoza</span>
      </footer>
    </article>
  );
}
