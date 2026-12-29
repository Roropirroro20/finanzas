import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CalendarCheck2, CreditCard, PieChart } from 'lucide-react';
import {
  calcHealthScore,
  calcMonthSummary,
  getCategoryBreakdown,
  getMonthTx,
  getOpeningBalance,
  getSixMonthCashflow,
  getUpcomingItems,
} from '../lib/calculations';
import { getCat } from '../lib/constants';
import { formatMonthShort } from '../lib/dates';
import { numVal } from '../lib/format';
import { TAP_PRIMARY } from '../lib/motion';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { AmountDisplay } from '../components/ui/AmountDisplay';
import { EmptyState } from '../components/ui/EmptyState';
import { MovementRow } from '../components/ui/MovementRow';
import { OnboardingBanner } from '../components/ui/OnboardingBanner';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { CategoryDonut } from '../components/charts/CategoryDonut';
import { CashflowBars } from '../components/charts/CashflowBars';
import type { FinanceState, Transaction, ViewId } from '../types/finance';

interface InicioViewProps {
  state: FinanceState;
  monthDate: Date;
  busy: boolean;
  onNavigate: (view: ViewId, categoryFilter?: string) => void;
  onOpenNewMov: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
  onOpenCardPay: () => void;
  onOpenNewFixed: () => void;
  onPayFixed: (fixedId: string) => void;
  onPayDebt: (debtId: string) => void;
}

export function InicioView({
  state,
  monthDate,
  busy,
  onNavigate,
  onOpenNewMov,
  onEditTx,
  onDeleteTx,
  onOpenCardPay,
  onOpenNewFixed,
  onPayFixed,
  onPayDebt,
}: InicioViewProps) {
  const { fmtCurrency } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [donutActiveId, setDonutActiveId] = useState<string | null>(null);
  const highlightedCatId = hoveredRowId ?? donutActiveId;
  const summary = useMemo(() => calcMonthSummary(state, monthDate), [state, monthDate]);
  const monthTx = useMemo(() => getMonthTx(state.transactions, monthDate), [state.transactions, monthDate]);
  const health = useMemo(() => calcHealthScore(summary), [summary]);
  const upcoming = useMemo(() => getUpcomingItems(state, monthDate), [state, monthDate]);
  const categories = useMemo(
    () => getCategoryBreakdown(monthTx, summary.monthExpense),
    [monthTx, summary.monthExpense]
  );
  const cashflow = useMemo(() => getSixMonthCashflow(state, monthDate), [state, monthDate]);
  const recent = useMemo(
    () => [...monthTx].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 6),
    [monthTx]
  );

  const isFirstRun = state.transactions.length === 0;
  const isMonthEmpty = summary.realTxCount === 0;
  const step1Done =
    (numVal(state.settings.sueldo) > 0 && numVal(state.settings.sueldo) !== 1025) ||
    getOpeningBalance(state) !== 0;

  const arcCirc = 2 * Math.PI * 38;
  const arcOffset = health.score === null ? arcCirc : arcCirc - (health.score / 100) * arcCirc;
  const arcColor =
    health.tone === 'green'
      ? 'var(--green)'
      : health.tone === 'amber'
        ? 'var(--amber)'
        : health.tone === 'clay'
          ? 'var(--clay)'
          : 'var(--line-strong)';

  const heroSub = (() => {
    if (isMonthEmpty) return 'Aún sin movimientos registrados en este mes.';
    if (summary.monthIncome === 0) return 'Aún no registras ingresos en este mes.';
    if (summary.monthBalance >= 0) {
      return (
        <>
          Este mes vas ahorrando <strong className="num">{summary.savePct}%</strong> de lo que ingresó.
        </>
      );
    }
    return (
      <>
        Este mes gastaste <strong className="num">{fmtCurrency(Math.abs(summary.monthBalance))}</strong> más de lo que ingresó.
      </>
    );
  })();

  const cardSub = (() => {
    if (summary.creditPaid > 0 && summary.creditPending === 0) {
      return `✓ Pagada (${fmtCurrency(summary.creditPaid)})`;
    }
    if (summary.creditPaid > 0) {
      return `de ${fmtCurrency(summary.creditSpent)} · pag. ${fmtCurrency(summary.creditPaid)}`;
    }
    if (summary.debitSpent > 0) {
      return `Débito aparte: ${fmtCurrency(summary.debitSpent)}`;
    }
    return 'consumo del mes';
  })();

  const debtSub = (() => {
    if (summary.debtOwe > 0 && summary.debtOwed > 0) {
      return `Debes ${fmtCurrency(summary.debtOwe)} · Te deben ${fmtCurrency(summary.debtOwed)}`;
    }
    if (summary.netDebt === 0) return 'al día';
    return summary.netDebt > 0 ? 'debes en neto' : 'te deben en neto';
  })();

  const totalUpcoming = upcoming.reduce((acc, it) => acc + it.amount, 0);
  const shownUpcoming = upcoming.slice(0, 5);
  const restUpcoming = upcoming.length - shownUpcoming.length;

  const renderUpcomingRow = (item: (typeof upcoming)[number]) => {
    const cat =
      item.kind === 'fixed' && item.category ? getCat(item.category) : { icon: '🤝', color: '#3471A6' };
    return (
      <div key={`${item.kind}-${item.id}`} className="up-row">
        <div className="cat-icon" style={{ background: `${cat.color}1e` }}>
          {cat.icon}
        </div>
        <div className="mov-info">
          <div className="mov-desc">{item.name}</div>
          <div className="mov-meta">
            <span>Vence {item.dueLabel}</span>
            {item.note && <span className="tag fixed">{item.note}</span>}
            {item.status.label && (
              <span className={`tag ${item.status.level === 'overdue' ? 'overdue' : 'soon'}`}>
                {item.status.label}
              </span>
            )}
          </div>
        </div>
        <div className="up-right">
          <div className="mov-amt">
            <AmountDisplay value={item.amount} />
          </div>
          <motion.button
            type="button"
            className="up-pay-btn"
            disabled={busy}
            whileTap={prefersReducedMotion || busy ? undefined : TAP_PRIMARY}
            onClick={() => (item.kind === 'fixed' ? onPayFixed(item.id) : onPayDebt(item.id))}
          >
            Pagar
          </motion.button>
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Fila superior Bento: Hero oscuro editorial + Salud / Disponible diario */}
      <div className="bento bento-top">
        <SpotlightCard
          as="section"
          className="hero-card"
          data-tour="hero-balance"
          aria-label="Balance del mes"
        >
          <div className="hero-top">
            <div className="hero-lbl-row">
              <span className="hero-lbl">Balance del mes</span>
              <span className="hero-month-tag">{formatMonthShort(monthDate)}</span>
            </div>
            <div className={`hero-amount ${summary.monthBalance < 0 ? 'neg' : ''}`}>
              <AnimatedNumber value={summary.monthBalance} signed />
            </div>
            <div className="hero-sub">{heroSub}</div>
          </div>

          <div className="hero-stats">
            <div className="hero-stat">
              <div className="k">Ingresos</div>
              <div className="v pos">
                <AnimatedNumber value={summary.monthIncome} />
              </div>
            </div>
            <div className="hero-stat">
              <div className="k">Egresos</div>
              <div className="v neg">
                <AnimatedNumber value={summary.monthExpense} />
              </div>
            </div>
            <div className="hero-stat">
              <div className="k">Ahorro</div>
              <div
                className={`v num ${
                  summary.monthIncome > 0 && summary.savePct < 0
                    ? 'neg'
                    : summary.monthIncome > 0 && summary.savePct > 0
                      ? 'pos'
                      : ''
                }`}
              >
                {summary.monthIncome > 0 ? `${summary.savePct}%` : '0%'}
              </div>
            </div>
          </div>

          <div className="hero-hist">
            <span>
              Acumulado histórico
              {getOpeningBalance(state) !== 0 && !summary.hasPriorTx ? ' (saldo inicial)' : ''}
            </span>
            <span className="hero-hist-val">
              <AmountDisplay value={summary.historicalCumulative} signed />
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard as="section" className="card status-card" aria-label="Salud financiera y disponible diario">
          <div>
            <div className="card-head" style={{ marginBottom: 12 }}>
              <div className="card-title">Salud financiera</div>
            </div>
            <div className="health-row">
              <div className="health-ring">
                <svg width="92" height="92" viewBox="0 0 92 92">
                  <circle cx="46" cy="46" r="38" fill="none" stroke="var(--surface-2)" strokeWidth="9" />
                  <circle
                    cx="46"
                    cy="46"
                    r="38"
                    fill="none"
                    stroke={arcColor}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={arcCirc}
                    strokeDashoffset={arcOffset}
                    style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease' }}
                  />
                </svg>
                <div className="hr-mid">
                  <div className="hr-score num">{health.score ?? '—'}</div>
                  <div className="hr-max num">/ 100</div>
                </div>
              </div>
              <div className="health-info">
                <div className="health-status">{health.status}</div>
                <div className="health-desc">{health.description}</div>
              </div>
            </div>
          </div>

          {summary.safeToSpend && (
            <div className="pace-box">
              <div>
                <div className="pace-lbl">Disponible diario</div>
                <div className="pace-sub num">
                  {summary.safeToSpend.hasIncome
                    ? summary.safeToSpend.pendingFixedMonth > 0
                      ? `Tras ${fmtCurrency(summary.safeToSpend.pendingFixedMonth)} en fijos · ${summary.safeToSpend.daysLeft} ${summary.safeToSpend.daysLeft === 1 ? 'día' : 'días'}`
                      : `${summary.safeToSpend.daysLeft} ${summary.safeToSpend.daysLeft === 1 ? 'día restante' : 'días restantes'} del mes`
                    : 'Registra tu ingreso del mes para calcularlo'}
                </div>
              </div>
              {summary.safeToSpend.hasIncome ? (
                <div className={`pace-val num ${summary.safeToSpend.safeTotal < 0 ? 'neg' : ''}`}>
                  <AmountDisplay value={summary.safeToSpend.dailySafe} signed />
                  <span style={{ fontSize: 11, opacity: 0.7 }}>/d</span>
                </div>
              ) : (
                <div className="pace-val muted">—</div>
              )}
            </div>
          )}
        </SpotlightCard>
      </div>

      {/* KPI Strip */}
      <div className="kpi-strip">
        <SpotlightCard className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-dot" style={{ background: 'var(--amber)' }} />
            <span>Gastos fijos</span>
          </div>
          <div className="kpi-val">
            <AnimatedNumber value={summary.fixedPaid} />
          </div>
          <div className="kpi-sub num">
            {summary.totalFixedPlanned > 0
              ? `de ${fmtCurrency(summary.totalFixedPlanned)} previstos`
              : 'sin fijos previstos'}
          </div>
        </SpotlightCard>

        <SpotlightCard className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-dot" style={{ background: 'var(--clay)' }} />
            <span>Variables</span>
          </div>
          <div className="kpi-val">
            <AnimatedNumber value={summary.variableSpent} />
          </div>
          <div className="kpi-sub">gastos del día a día</div>
        </SpotlightCard>

        <SpotlightCard className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-dot" style={{ background: 'var(--indigo)' }} />
            <span>T. Crédito</span>
          </div>
          <div className="kpi-val">
            <AnimatedNumber value={summary.creditPending} />
          </div>
          <div className="kpi-sub num">{cardSub}</div>
          <button type="button" className="kpi-btn" onClick={onOpenCardPay}>
            <CreditCard size={12} strokeWidth={2} />
            <span>Pagar tarjeta</span>
          </button>
        </SpotlightCard>

        <SpotlightCard className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-dot" style={{ background: 'var(--blue)' }} />
            <span>Deuda neta</span>
          </div>
          <div className="kpi-val">
            <AnimatedNumber value={Math.abs(summary.netDebt)} />
          </div>
          <div className="kpi-sub num">{debtSub}</div>
        </SpotlightCard>
      </div>

      {/* Onboarding o banner de mes vacío */}
      {(isFirstRun || isMonthEmpty) && (
        <OnboardingBanner
          isFirstRun={isFirstRun}
          monthDate={monthDate}
          step1Done={step1Done}
          step2Done={state.transactions.length > 0}
          step3Done={state.fixedExpenses.length > 0}
          historicalCumulative={summary.historicalCumulative}
          pendingFixedMonth={summary.pendingFixedMonth}
          onOpenSettings={() => onNavigate('ajustes')}
          onAddMovement={onOpenNewMov}
          onAddFixed={onOpenNewFixed}
        />
      )}

      {/* Bento principal: Categorías + Próximos vencimientos */}
      {!isFirstRun && (
        <div className="bento bento-main">
          {!isMonthEmpty && (
            <SpotlightCard as="section" className="card">
              <div className="card-head">
                <div className="card-title">Gastos por categoría</div>
                <button type="button" className="card-link" onClick={() => onNavigate('movimientos')}>
                  Ver todos <ArrowRight size={13} />
                </button>
              </div>
              {categories.length === 0 ? (
                <EmptyState
                  icon={PieChart}
                  title="Aún sin egresos"
                  description="Cuando registres gastos en este mes aparecerá el desglose por categoría."
                  compact
                />
              ) : (
                <div className="cat-split">
                  <CategoryDonut
                    items={categories}
                    total={summary.monthExpense}
                    externalActiveId={hoveredRowId}
                    onActiveChange={setDonutActiveId}
                    onSelectCategory={(catId) => onNavigate('movimientos', catId)}
                  />
                  <div
                    className="cat-list"
                    onPointerLeave={(e) => {
                      if (e.pointerType === 'mouse') setHoveredRowId(null);
                    }}
                  >
                    {categories.map((cat) => {
                      const isActive = highlightedCatId === cat.categoryId;
                      const isDimmed = highlightedCatId !== null && !isActive;
                      return (
                        <button
                          key={cat.categoryId}
                          type="button"
                          className={`cat-row-btn${isActive ? ' is-active' : ''}`}
                          style={{
                            opacity: isDimmed ? 0.62 : 1,
                            transition: prefersReducedMotion ? 'none' : 'opacity 0.18s ease, background 0.18s ease',
                          }}
                          onPointerEnter={(e) => {
                            if (e.pointerType === 'mouse') setHoveredRowId(cat.categoryId);
                          }}
                          onFocus={() => setHoveredRowId(cat.categoryId)}
                          onBlur={() => setHoveredRowId((prev) => (prev === cat.categoryId ? null : prev))}
                          onClick={() => onNavigate('movimientos', cat.categoryId)}
                          title={`Ver movimientos de ${cat.name}`}
                        >
                          <div className="cat-icon" style={{ background: `${cat.color}1e` }}>
                            {cat.icon}
                          </div>
                          <div className="cat-info">
                            <div className="cat-name-row">
                              <span className="cat-name">{cat.name}</span>
                              <span className="cat-amount">
                                <AmountDisplay value={cat.amount} />
                              </span>
                            </div>
                            <div className="cat-bar">
                              <div style={{ width: `${cat.pct}%`, background: cat.color }} />
                            </div>
                          </div>
                          <div className="cat-right">
                            <span className="cat-pct num">{cat.pct}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </SpotlightCard>
          )}

          <SpotlightCard as="section" className={`card ${isMonthEmpty ? 'card-full' : ''}`}>
            <div className="card-head">
              <div className="card-title">Próximos vencimientos</div>
              <button type="button" className="card-link" onClick={() => onNavigate('cuentas')}>
                Ver todos <ArrowRight size={13} />
              </button>
            </div>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarCheck2}
                title="Todo al día"
                description="No tienes gastos fijos ni deudas pendientes por pagar en este mes."
                compact
              />
            ) : (
              <>
                <div className="up-summary">
                  <span>Pendiente ({upcoming.length})</span>
                  <strong className="num">{fmtCurrency(totalUpcoming)}</strong>
                </div>
                {shownUpcoming.map(renderUpcomingRow)}
                {restUpcoming > 0 && (
                  <div className="up-more">
                    <button type="button" className="card-link" onClick={() => onNavigate('cuentas')}>
                      Ver los {restUpcoming} restantes <ArrowRight size={13} />
                    </button>
                  </div>
                )}
              </>
            )}
          </SpotlightCard>
        </div>
      )}

      {/* Si es primera vez pero ya cargó fijos/deudas, igual mostrar vencimientos */}
      {isFirstRun && upcoming.length > 0 && (
        <SpotlightCard as="section" className="card sec-block">
          <div className="card-head">
            <div className="card-title">Próximos vencimientos</div>
            <button type="button" className="card-link" onClick={() => onNavigate('cuentas')}>
              Ver todos <ArrowRight size={13} />
            </button>
          </div>
          {shownUpcoming.map(renderUpcomingRow)}
        </SpotlightCard>
      )}

      {/* Flujo 6 meses (ancho completo) + Últimos movimientos */}
      {!isFirstRun && (
        <div className="bento">
          <SpotlightCard as="section" className="card card-full">
            <div className="card-head">
              <div className="card-title">Ingresos vs egresos</div>
              <button type="button" className="card-link" onClick={() => onNavigate('analisis')}>
                Ver análisis <ArrowRight size={13} />
              </button>
            </div>
            <CashflowBars
              labels={cashflow.labels}
              incomes={cashflow.incomes}
              expenses={cashflow.expenses}
              wide
            />
          </SpotlightCard>

          {monthTx.length > 0 && (
            <SpotlightCard as="section" className="card card-full">
              <div className="card-head">
                <div className="card-title">Últimos movimientos</div>
                <button type="button" className="card-link" onClick={() => onNavigate('movimientos')}>
                  Ver todos <ArrowRight size={13} />
                </button>
              </div>
              <div className="mov-list">
                {recent.map((tx) => (
                  <MovementRow key={tx.id} tx={tx} onEdit={onEditTx} onDelete={onDeleteTx} />
                ))}
              </div>
            </SpotlightCard>
          )}
        </div>
      )}
    </div>
  );
}
