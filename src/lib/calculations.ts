import { createEmptyState, DEFAULT_BUDGET, getCat, MONTHS } from './constants';
import {
  addMonthsKey,
  clampDueDay,
  daysInMonth,
  diffDays,
  monthKey,
  parseLocalDate,
  realMonthKey,
  todayDate,
  txMonth,
} from './dates';
import { fmt, normalizeZero, numVal, round2 } from './format';
import type {
  AvgResult,
  CategoryBreakdownItem,
  Debt,
  DueStatus,
  FinanceState,
  FixedExpense,
  FrequentTemplate,
  GoalPacing,
  HealthResult,
  InstallmentPlan,
  MonthlyGoal,
  MonthSummary,
  Recommendation,
  SafeToSpendInfo,
  Transaction,
  TxType,
  UpcomingItem,
} from '../types/finance';

function dedupeById<T extends { id: string }>(arr: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    if (item.id && seen.has(item.id)) continue;
    if (item.id) seen.add(item.id);
    out.push(item);
  }
  return out;
}

export function normalizeState(raw?: Partial<FinanceState> | null): FinanceState {
  if (!raw) return createEmptyState();
  const base = createEmptyState();
  const rawSettings = raw.settings ?? ({} as Partial<FinanceState['settings']>);
  return {
    transactions: Array.isArray(raw.transactions) ? dedupeById(raw.transactions) : [],
    fixedExpenses: Array.isArray(raw.fixedExpenses) ? dedupeById(raw.fixedExpenses) : [],
    debts: Array.isArray(raw.debts) ? dedupeById(raw.debts) : [],
    monthlyGoals: Array.isArray(raw.monthlyGoals) ? dedupeById(raw.monthlyGoals) : [],
    goals: {
      generalPct: numVal(raw.goals?.generalPct) || base.goals.generalPct,
      specific: Array.isArray(raw.goals?.specific) ? raw.goals.specific : [],
    },
    settings: {
      ...base.settings,
      ...rawSettings,
      sueldo: numVal(rawSettings.sueldo) > 0 ? round2(numVal(rawSettings.sueldo)) : base.settings.sueldo,
      openingBalance: round2(numVal(rawSettings.openingBalance)),
      fxRate: numVal(rawSettings.fxRate) > 0 ? round2(numVal(rawSettings.fxRate)) : base.settings.fxRate,
      budget: {
        ...DEFAULT_BUDGET,
        ...(rawSettings.budget ?? {}),
      },
      ...(rawSettings.tutorialSeen !== undefined ? { tutorialSeen: Boolean(rawSettings.tutorialSeen) } : {}),
    },
  };
}

export function migrateCreatedMonth(
  state: FinanceState,
  now: Date = new Date()
): { state: FinanceState; changed: boolean } {
  const rk = realMonthKey(now);
  let changed = false;
  const fixedExpenses = state.fixedExpenses.map((f) => {
    if (!f.createdMonth) {
      changed = true;
      return { ...f, createdMonth: f.startMonth || rk };
    }
    return f;
  });
  const debts = state.debts.map((d) => {
    if (!d.createdMonth) {
      changed = true;
      return { ...d, createdMonth: rk };
    }
    return d;
  });
  if (!changed) return { state, changed: false };
  return { state: { ...state, fixedExpenses, debts }, changed: true };
}

export function isRealFlow(t: Transaction | null | undefined): t is Transaction {
  return Boolean(t && !t.isCardPayment);
}

export function getMonthTx(transactions: Transaction[], monthDate: Date): Transaction[] {
  const k = monthKey(monthDate);
  return transactions.filter((t) => txMonth(t) === k);
}

export function sumBy(txs: Transaction[], type: TxType): number {
  return round2(
    txs
      .filter((t) => isRealFlow(t) && t.type === type)
      .reduce((acc, t) => acc + numVal(t.amount), 0)
  );
}

export function sumCardPayments(txs: Transaction[]): number {
  return round2(
    txs
      .filter((t) => Boolean(t && t.isCardPayment))
      .reduce((acc, t) => acc + numVal(t.amount), 0)
  );
}

export function getOpeningBalance(state: FinanceState): number {
  return round2(numVal(state.settings?.openingBalance));
}

export function getFxRate(state: FinanceState): number {
  const r = numVal(state.settings?.fxRate);
  return r > 0 ? r : 3.75;
}

export function fixedPenAmount(f: FixedExpense, fx: number): number {
  if (f.currency === 'USD' && numVal(f.origAmount) > 0) {
    return round2(numVal(f.origAmount) * fx);
  }
  return round2(numVal(f.amount));
}

export function fixedEndMonth(f: FixedExpense): string | null {
  if (!f.termMonths || !f.startMonth) return null;
  return addMonthsKey(f.startMonth, f.termMonths - 1);
}

export function fixedAppliesToMonth(f: FixedExpense, mKey: string): boolean {
  const created = f.createdMonth || f.startMonth || '0000-00';
  const end = fixedEndMonth(f);
  return created <= mKey && (!end || end >= mKey);
}

export function calcFixedRemain(f: FixedExpense, mKey: string, paidInMonth: boolean): number | null {
  if (!f.termMonths || !f.startMonth) return null;
  const end = fixedEndMonth(f);
  if (!end) return null;
  const [ey, emo] = end.split('-').map(Number);
  const refKey = mKey < f.startMonth ? f.startMonth : mKey;
  const [ry, rmo] = refKey.split('-').map(Number);
  let remain = Math.max(0, (ey * 12 + (emo - 1)) - (ry * 12 + (rmo - 1)) + 1);
  if (paidInMonth && mKey >= f.startMonth) {
    remain = Math.max(0, remain - 1);
  }
  return remain;
}

export function isDebtVisibleInMonth(d: Debt, mKey: string): boolean {
  if ((d.createdMonth || '0000-00') > mKey) return false;
  if (d.settled && d.settledMonth && d.settledMonth < mKey) return false;
  return true;
}

export function isDebtSettledInMonth(d: Debt, mKey: string): boolean {
  return Boolean(d.settled && (!d.settledMonth || d.settledMonth <= mKey));
}

export function carryOverInto(state: FinanceState, monthDate: Date): number {
  const mk = monthKey(monthDate);
  let carry = getOpeningBalance(state);
  for (const t of state.transactions) {
    if (isRealFlow(t) && txMonth(t) < mk) {
      carry += (t.type === 'in' ? 1 : -1) * numVal(t.amount);
    }
  }
  return normalizeZero(round2(carry));
}

export function hasPriorMonthTx(transactions: Transaction[], monthDate: Date): boolean {
  const mk = monthKey(monthDate);
  return transactions.some((t) => isRealFlow(t) && txMonth(t) < mk);
}

export function getCardCreditTotals(txs: Transaction[]): {
  creditSpent: number;
  creditPaid: number;
  creditPending: number;
  debitSpent: number;
} {
  const realOut = txs.filter((t) => isRealFlow(t) && t.type === 'out');
  const creditSpent = round2(
    realOut.filter((t) => t.method === 'credito').reduce((a, t) => a + numVal(t.amount), 0)
  );
  const debitSpent = round2(
    realOut.filter((t) => t.method === 'debito').reduce((a, t) => a + numVal(t.amount), 0)
  );
  const creditPaid = sumCardPayments(txs);
  return {
    creditSpent,
    creditPaid,
    creditPending: Math.max(0, round2(creditSpent - creditPaid)),
    debitSpent,
  };
}

export function calcMonthSummary(
  state: FinanceState,
  monthDate: Date,
  now: Date = new Date()
): MonthSummary {
  const mKey = monthKey(monthDate);
  const rk = realMonthKey(now);
  const fx = getFxRate(state);
  const txs = getMonthTx(state.transactions, monthDate);
  const realTxs = txs.filter(isRealFlow);
  const outTxs = realTxs.filter((t) => t.type === 'out');

  const monthIncome = sumBy(txs, 'in');
  const monthExpense = sumBy(txs, 'out');
  // Lógica mensual independiente: balance exclusivo del mes visible
  const monthBalance = normalizeZero(round2(monthIncome - monthExpense));
  const carryBeforeMonth = carryOverInto(state, monthDate);
  // Saldo acumulado histórico (dato secundario discreto)
  const historicalCumulative = normalizeZero(round2(carryBeforeMonth + monthBalance));
  const hasPriorTx = hasPriorMonthTx(state.transactions, monthDate);
  const savePct = monthIncome > 0 ? Math.round((monthBalance / monthIncome) * 100) : 0;

  const activeFixed = state.fixedExpenses.filter(
    (f) => f.active !== false && fixedAppliesToMonth(f, mKey)
  );
  const paidFixedIds = new Set(outTxs.filter((t) => t.fixedId).map((t) => t.fixedId as string));
  const fixedPaid = round2(outTxs.filter((t) => t.fixedId).reduce((a, t) => a + numVal(t.amount), 0));
  const variableSpent = normalizeZero(round2(monthExpense - fixedPaid));
  const totalFixedPlanned = round2(activeFixed.reduce((a, f) => a + fixedPenAmount(f, fx), 0));
  const pendingFixedMonth = round2(
    activeFixed
      .filter((f) => !paidFixedIds.has(f.id))
      .reduce((a, f) => a + fixedPenAmount(f, fx), 0)
  );

  const { creditSpent, creditPaid, creditPending, debitSpent } = getCardCreditTotals(txs);

  const activeDebts = state.debts.filter(
    (d) => isDebtVisibleInMonth(d, mKey) && !isDebtSettledInMonth(d, mKey)
  );
  const debtOwe = round2(
    activeDebts.filter((d) => d.direction === 'owe').reduce((a, d) => a + numVal(d.amount), 0)
  );
  const debtOwed = round2(
    activeDebts.filter((d) => d.direction === 'owed').reduce((a, d) => a + numVal(d.amount), 0)
  );
  const netDebt = normalizeZero(round2(debtOwe - debtOwed));

  let safeToSpend: SafeToSpendInfo | null = null;
  if (mKey === rk) {
    const daysLeft = Math.max(1, daysInMonth(now.getFullYear(), now.getMonth()) - now.getDate() + 1);
    const safeTotal = normalizeZero(round2(monthBalance - pendingFixedMonth));
    const dailySafe = normalizeZero(round2(safeTotal / daysLeft));
    safeToSpend = {
      available: monthIncome > 0 || monthExpense > 0 || pendingFixedMonth > 0,
      hasIncome: monthIncome > 0,
      safeTotal,
      dailySafe,
      daysLeft,
      pendingFixedMonth,
    };
  }

  return {
    monthKey: mKey,
    monthIncome,
    monthExpense,
    monthBalance,
    carryBeforeMonth,
    historicalCumulative,
    hasPriorTx,
    savePct,
    fixedPaid,
    variableSpent,
    totalFixedPlanned,
    pendingFixedMonth,
    creditSpent,
    creditPaid,
    creditPending,
    debitSpent,
    debtOwe,
    debtOwed,
    netDebt,
    safeToSpend,
    realTxCount: realTxs.length,
    totalTxCount: txs.length,
  };
}

export function getDueStatus(
  dueDateObj: Date | null,
  mKey: string,
  now: Date = new Date()
): DueStatus {
  const rk = realMonthKey(now);
  if (mKey < rk) return { level: 'overdue', label: 'no pagado' };
  if (!dueDateObj || mKey !== rk) return { level: 'normal', label: '' };
  const diff = diffDays(dueDateObj, todayDate(now));
  if (diff < 0) return { level: 'overdue', label: `venció hace ${Math.abs(diff)} d` };
  if (diff === 0) return { level: 'soon', label: 'vence hoy' };
  if (diff <= 3) return { level: 'soon', label: `en ${diff} ${diff === 1 ? 'día' : 'días'}` };
  return { level: 'normal', label: '' };
}

export function getUpcomingItems(
  state: FinanceState,
  monthDate: Date,
  now: Date = new Date()
): UpcomingItem[] {
  const mKey = monthKey(monthDate);
  const y = monthDate.getFullYear();
  const m = monthDate.getMonth();
  const fx = getFxRate(state);
  const mAbbr = MONTHS[m].substring(0, 3);
  const paidIds = new Set(
    getMonthTx(state.transactions, monthDate)
      .filter((t) => isRealFlow(t) && t.type === 'out' && t.fixedId)
      .map((t) => t.fixedId as string)
  );

  const items: UpcomingItem[] = [];

  state.fixedExpenses
    .filter((f) => f.active !== false && fixedAppliesToMonth(f, mKey) && !paidIds.has(f.id))
    .forEach((f) => {
      const clamped = f.dueDay ? clampDueDay(y, m, f.dueDay) : null;
      const dueDateObj = clamped ? new Date(y, m, clamped) : null;
      items.push({
        id: f.id,
        kind: 'fixed',
        name: f.name,
        amount: fixedPenAmount(f, fx),
        dueDateObj,
        category: f.category,
        dueLabel: clamped ? `el ${clamped} de ${mAbbr}.` : 'sin fecha fija',
        status: getDueStatus(dueDateObj, mKey, now),
        note: f.installment || (f.termMonths && f.startMonth) ? formatInstallmentTag(f, mKey) : null,
      });
    });

  state.debts
    .filter(
      (d) =>
        isDebtVisibleInMonth(d, mKey) &&
        !isDebtSettledInMonth(d, mKey) &&
        d.direction === 'owe' &&
        Boolean(d.dueDate) &&
        (d.dueDate as string).substring(0, 7) <= mKey
    )
    .forEach((d) => {
      const dd = parseLocalDate(d.dueDate);
      if (!dd) return;
      const [, dm, day] = (d.dueDate as string).split('-');
      items.push({
        id: d.id,
        kind: 'debt',
        name: `Deuda: ${d.person}`,
        amount: round2(numVal(d.amount)),
        dueDateObj: dd,
        category: null,
        dueLabel: `el ${day} ${MONTHS[Number(dm) - 1].substring(0, 3)}`,
        status: getDueStatus(dd, mKey, now),
        note: null,
      });
    });

  items.sort((a, b) => {
    const ta = a.dueDateObj ? a.dueDateObj.getTime() : Number.POSITIVE_INFINITY;
    const tb = b.dueDateObj ? b.dueDateObj.getTime() : Number.POSITIVE_INFINITY;
    return ta - tb;
  });

  return items;
}

export function calcHealthScore(summary: MonthSummary): HealthResult {
  if (summary.realTxCount === 0 || summary.monthIncome === 0) {
    return {
      score: null,
      status: summary.monthExpense > 0 ? 'Sin ingresos' : 'Sin datos',
      description:
        summary.monthExpense > 0
          ? 'Registra tus ingresos del mes para calcular tu salud financiera.'
          : 'Registra ingresos y gastos del mes para calcular tu salud financiera.',
      tone: 'muted',
    };
  }
  const saveRate = (summary.monthIncome - summary.monthExpense) / summary.monthIncome;
  const fixedForRatio = Math.max(summary.fixedPaid, summary.totalFixedPlanned);
  const fixedRatio = fixedForRatio / summary.monthIncome;
  const debtRatio = summary.debtOwe / summary.monthIncome;

  let score = 0;
  score += Math.max(0, Math.min(45, (saveRate / 0.2) * 45));
  score += Math.max(0, Math.min(35, (1 - Math.min(1, fixedRatio / 0.6)) * 35));
  score += Math.max(0, Math.min(20, (1 - Math.min(1, debtRatio / 1)) * 20));
  score = Math.round(Math.max(0, Math.min(100, score)));

  if (score >= 70) {
    return {
      score,
      status: 'Saludable',
      description: 'Buen equilibrio entre ingresos, gastos fijos y ahorro.',
      tone: 'green',
    };
  }
  if (score >= 45) {
    return {
      score,
      status: 'Atención',
      description: 'Hay margen de mejora. Revisa tus recomendaciones en Análisis.',
      tone: 'amber',
    };
  }
  return {
    score,
    status: 'En riesgo',
    description: 'Tus gastos están apretando tu ahorro. Mira Análisis para priorizar.',
    tone: 'clay',
  };
}

export function getCategoryBreakdown(txs: Transaction[], totalExpense: number): CategoryBreakdownItem[] {
  const map = new Map<string, number>();
  txs
    .filter((t) => isRealFlow(t) && t.type === 'out')
    .forEach((t) => {
      map.set(t.category, round2((map.get(t.category) ?? 0) + numVal(t.amount)));
    });
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([categoryId, amount]) => {
      const cat = getCat(categoryId);
      const pct = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0;
      return {
        categoryId,
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        amount,
        pct,
      };
    });
}

export function getSixMonthCashflow(
  state: FinanceState,
  monthDate: Date
): { labels: string[]; incomes: number[]; expenses: number[] } {
  const labels: string[] = [];
  const incomes: number[] = [];
  const expenses: number[] = [];
  for (let i = 5; i >= 0; i--) {
    const m = new Date(monthDate.getFullYear(), monthDate.getMonth() - i, 1);
    const txs = getMonthTx(state.transactions, m);
    labels.push(MONTHS[m.getMonth()].substring(0, 3));
    incomes.push(sumBy(txs, 'in'));
    expenses.push(sumBy(txs, 'out'));
  }
  return { labels, incomes, expenses };
}

export function getTwelveMonthCumulative(
  state: FinanceState,
  monthDate: Date
): { labels: string[]; values: number[] } {
  const months: Date[] = [];
  for (let i = 11; i >= 0; i--) {
    months.push(new Date(monthDate.getFullYear(), monthDate.getMonth() - i, 1));
  }
  let acc = carryOverInto(state, months[0]);
  const labels: string[] = [];
  const values: number[] = [];
  for (const m of months) {
    const txs = getMonthTx(state.transactions, m);
    acc = normalizeZero(round2(acc + sumBy(txs, 'in') - sumBy(txs, 'out')));
    labels.push(`${MONTHS[m.getMonth()].substring(0, 3)} '${String(m.getFullYear()).slice(2)}`);
    values.push(acc);
  }
  return { labels, values };
}

export function avgRecent(
  state: FinanceState,
  monthDate: Date,
  kind: 'in' | 'out' | 'save',
  n = 3
): AvgResult {
  const vals: number[] = [];
  for (let i = 1; i <= n; i++) {
    const m = new Date(monthDate.getFullYear(), monthDate.getMonth() - i, 1);
    const txs = getMonthTx(state.transactions, m).filter(isRealFlow);
    if (kind === 'in') {
      const v = sumBy(txs, 'in');
      if (v > 0) vals.push(v);
    } else if (kind === 'out') {
      const v = sumBy(txs, 'out');
      if (v > 0) vals.push(v);
    } else if (txs.length > 0) {
      vals.push(round2(sumBy(txs, 'in') - sumBy(txs, 'out')));
    }
  }
  if (vals.length === 0) {
    const cur = getMonthTx(state.transactions, monthDate).filter(isRealFlow);
    if (kind === 'in') {
      const v = sumBy(cur, 'in');
      if (v > 0) return { avg: v, n: 1, includesCurrent: true };
    } else if (kind === 'out') {
      const v = sumBy(cur, 'out');
      if (v > 0) return { avg: v, n: 1, includesCurrent: true };
    } else if (cur.length > 0) {
      return { avg: round2(sumBy(cur, 'in') - sumBy(cur, 'out')), n: 1, includesCurrent: true };
    }
    return { avg: 0, n: 0, includesCurrent: false };
  }
  return {
    avg: round2(vals.reduce((a, b) => a + b, 0) / vals.length),
    n: vals.length,
    includesCurrent: false,
  };
}

export function getRecommendations(
  state: FinanceState,
  monthDate: Date,
  baseIn: number,
  svA: AvgResult,
  privacyMode = false
): Recommendation[] {
  const money = (v: number) => (privacyMode ? 'S/ ••••' : `S/ ${fmt(v)}`);
  const recs: Recommendation[] = [];
  const summary = calcMonthSummary(state, monthDate);
  const budget = state.settings.budget ?? DEFAULT_BUDGET;
  const txs = getMonthTx(state.transactions, monthDate);
  const monthlyExp =
    summary.monthExpense > 0
      ? summary.monthExpense
      : summary.totalFixedPlanned > 0
        ? summary.totalFixedPlanned
        : avgRecent(state, monthDate, 'out').avg;

  if (summary.monthIncome > 0) {
    const rate = summary.savePct;
    if (rate >= budget.savings) {
      recs.push({
        tone: 'good',
        icon: '✓',
        title: `Ahorras ${rate}% este mes`,
        text: `Vas por encima de tu meta de ${budget.savings}%. Excelente disciplina.`,
      });
    } else if (rate >= 0) {
      recs.push({
        tone: 'warn',
        icon: '○',
        title: `Ahorras ${rate}% este mes`,
        text: `Tu meta es ${budget.savings}%. Revisa tus categorías variables más altas para acercarte.`,
      });
    } else {
      recs.push({
        tone: 'warn',
        icon: '!',
        title: 'Estás gastando más de lo que ingresa',
        text: 'Este mes tus egresos superan tus ingresos. Prioriza recortar gastos variables.',
      });
    }
  }

  if (baseIn > 0 && summary.totalFixedPlanned > 0) {
    const fr = Math.round((summary.totalFixedPlanned / baseIn) * 100);
    recs.push(
      fr > budget.needs
        ? {
            tone: 'warn',
            icon: '◇',
            title: `Tus gastos fijos son ${fr}% de tu ingreso`,
            text: `Tu límite de necesidades es ${budget.needs}%. Evalúa qué suscripciones o servicios puedes reducir.`,
          }
        : {
            tone: 'good',
            icon: '◇',
            title: `Gastos fijos en ${fr}% de tu ingreso`,
            text: `Dentro de tu límite de ${budget.needs}% para necesidades. Buen manejo de compromisos.`,
          }
    );
  }

  if (monthlyExp > 0) {
    recs.push({
      tone: 'info',
      icon: '🛡️',
      title: 'Fondo de emergencia sugerido',
      text: `Entre ${money(monthlyExp * 3)} y ${money(monthlyExp * 6)} (3 a 6 meses de gastos). Construirlo es el primer paso antes de invertir.`,
    });
  }

  if (summary.creditPending > 0) {
    recs.push({
      tone: 'warn',
      icon: '💳',
      title: `${money(summary.creditPending)} pendientes en tarjeta de crédito`,
      text: 'Paga el total antes del cierre para no generar intereses. Usa "Pagar tarjeta" para no duplicar egresos.',
    });
  }

  if (summary.debtOwe > 0 && baseIn > 0) {
    const dr = Math.round((summary.debtOwe / baseIn) * 100);
    recs.push({
      tone: dr > 30 ? 'warn' : 'info',
      icon: '⬆️',
      title: `Debes ${money(summary.debtOwe)} en total`,
      text:
        dr > 30
          ? `Equivale a ${dr}% de tu ingreso mensual. Prioriza las deudas con vencimiento más próximo.`
          : 'Manejable frente a tu ingreso. Mantén tus pagos antes de cada vencimiento.',
    });
  }

  const breakdown = getCategoryBreakdown(txs, summary.monthExpense);
  if (breakdown.length > 0) {
    const top = breakdown[0];
    recs.push({
      tone: 'info',
      icon: top.icon,
      title: `Tu mayor gasto: ${top.name}`,
      text: `${money(top.amount)} (${top.pct}%) este mes. Si buscas recortar, es la categoría con más margen.`,
    });
  }

  if (svA.n > 0 && svA.avg > 0 && monthlyExp > 0) {
    recs.push({
      tone: 'good',
      icon: '📈',
      title: 'Cuando tengas tu fondo listo',
      text: `Con un ahorro estable de ${money(svA.avg)}/mes, puedes explorar instrumentos de bajo riesgo (depósitos a plazo o fondos mutuos conservadores). Consulta siempre con un asesor certificado.`,
    });
  }

  return recs;
}

export function getFrequentTemplates(
  transactions: Transaction[],
  type: TxType,
  limit = 6
): FrequentTemplate[] {
  const map = new Map<string, FrequentTemplate>();
  transactions.forEach((t) => {
    if (!isRealFlow(t) || t.type !== type || t.fixedId || t.debtId) return;
    const desc = (t.description ?? '').trim();
    if (!desc) return;
    const key = `${desc.toLowerCase()}|${t.category}`;
    const parsed = parseLocalDate(t.date);
    const stamp = t.createdAt ?? (parsed ? parsed.getTime() : 0);
    const prev = map.get(key);
    if (!prev) {
      map.set(key, {
        count: 1,
        lastStamp: stamp,
        description: desc,
        category: t.category,
        method: t.method || 'efectivo',
        amount: round2(numVal(t.amount)),
        currency: t.currency ?? 'PEN',
        origAmount: t.origAmount ?? null,
      });
    } else {
      prev.count += 1;
      if (stamp >= prev.lastStamp) {
        prev.lastStamp = stamp;
        prev.description = desc;
        prev.method = t.method || prev.method;
        prev.amount = round2(numVal(t.amount));
        prev.currency = t.currency ?? 'PEN';
        prev.origAmount = t.origAmount ?? null;
      }
    }
  });
  return [...map.values()]
    .sort((a, b) => b.count - a.count || b.lastStamp - a.lastStamp)
    .slice(0, limit);
}

export function spentInCatMonth(transactions: Transaction[], catId: string, mKey: string): number {
  return round2(
    transactions
      .filter((t) => isRealFlow(t) && t.type === 'out' && t.category === catId && txMonth(t) === mKey)
      .reduce((a, t) => a + numVal(t.amount), 0)
  );
}

export function calcCategoryGoalPacing(
  spent: number,
  limit: number,
  monthDate: Date,
  now: Date = new Date()
): GoalPacing {
  const safeLimit = Math.max(0, numVal(limit));
  const safeSpent = Math.max(0, numVal(spent));
  const pct = safeLimit > 0 ? Math.round((safeSpent / safeLimit) * 100) : 0;
  const barWidth = Math.min(100, pct);
  const over = safeSpent > safeLimit;
  const nearLimit = !over && pct >= 80;
  const remaining = Math.max(0, round2(safeLimit - safeSpent));

  const mKey = monthKey(monthDate);
  const isCurrentMonth = mKey === realMonthKey(now);
  const totalDays = daysInMonth(monthDate.getFullYear(), monthDate.getMonth());
  const elapsedDays = isCurrentMonth ? now.getDate() : mKey < realMonthKey(now) ? totalDays : 0;
  const daysLeft = isCurrentMonth ? Math.max(1, totalDays - now.getDate() + 1) : totalDays;
  const pacingPct = isCurrentMonth ? Math.round((elapsedDays / totalDays) * 100) : 0;
  const dailyLeft = isCurrentMonth && !over ? round2(remaining / daysLeft) : 0;
  const aheadOfPace = isCurrentMonth && !over && pct > pacingPct + 5;

  return {
    pct,
    barWidth,
    over,
    nearLimit,
    pacingPct,
    isCurrentMonth,
    dailyLeft,
    aheadOfPace,
    remaining,
    daysLeft,
  };
}

export function getPreviousMonthGoalsToCopy(
  monthlyGoals: MonthlyGoal[],
  targetMonthKey: string
): MonthlyGoal[] {
  const prevKey = addMonthsKey(targetMonthKey, -1);
  const existingCats = new Set(
    monthlyGoals.filter((g) => g.month === targetMonthKey).map((g) => g.category)
  );
  return monthlyGoals.filter((g) => g.month === prevKey && !existingCats.has(g.category));
}

function frenchTotal(principal: number, months: number, tem: number): number {
  return principal * (tem / (1 - Math.pow(1 + tem, -months))) * months;
}

export function calcInstallmentFromTea(
  principal: number,
  months: number,
  teaPct: number
): InstallmentPlan | null {
  if (!Number.isFinite(principal) || principal <= 0 || !Number.isInteger(months) || months < 2) {
    return null;
  }
  const p = round2(principal);
  const safeTea = Number.isFinite(teaPct) && teaPct > 0 ? teaPct : 0;
  if (safeTea === 0) {
    return {
      principal: p,
      months,
      withInterest: false,
      teaPct: 0,
      temPct: 0,
      monthlyPayment: round2(p / months),
      totalPayable: p,
      totalInterest: 0,
    };
  }
  const tem = Math.pow(1 + safeTea / 100, 1 / 12) - 1;
  const monthlyPayment = round2((p * tem) / (1 - Math.pow(1 + tem, -months)));
  const totalPayable = round2(monthlyPayment * months);
  const totalInterest = Math.max(0, round2(totalPayable - p));
  return {
    principal: p,
    months,
    withInterest: true,
    teaPct: round2(safeTea),
    temPct: round2(tem * 100),
    monthlyPayment,
    totalPayable,
    totalInterest,
  };
}

export function calcInstallmentFromTotal(
  principal: number,
  months: number,
  totalPayable: number
): InstallmentPlan | null {
  if (
    !Number.isFinite(principal) ||
    principal <= 0 ||
    !Number.isInteger(months) ||
    months < 2 ||
    !Number.isFinite(totalPayable) ||
    totalPayable <= 0
  ) {
    return null;
  }
  const p = round2(principal);
  const t = round2(totalPayable);
  if (t <= p) {
    return {
      principal: p,
      months,
      withInterest: false,
      teaPct: 0,
      temPct: 0,
      monthlyPayment: round2(p / months),
      totalPayable: p,
      totalInterest: 0,
    };
  }
  const monthlyPayment = round2(t / months);
  const totalInterest = round2(t - p);
  let lo = 0;
  let hi = 0.05;
  while (frenchTotal(p, months, hi) < t && hi < 20) {
    hi *= 2;
  }
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    if (frenchTotal(p, months, mid) < t) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const tem = (lo + hi) / 2;
  const teaPct = round2((Math.pow(1 + tem, 12) - 1) * 100);
  const temPct = round2(tem * 100);
  return {
    principal: p,
    months,
    withInterest: true,
    teaPct,
    temPct,
    monthlyPayment,
    totalPayable: t,
    totalInterest,
  };
}

export function calcFixedInstallmentNumber(f: FixedExpense, mKey: string): number | null {
  if (!f.termMonths || !f.startMonth) return null;
  const [sy, sm] = f.startMonth.split('-').map(Number);
  const [my, mm] = mKey.split('-').map(Number);
  const idx = (my * 12 + (mm - 1)) - (sy * 12 + (sm - 1)) + 1;
  if (idx < 1 || idx > f.termMonths) return null;
  return idx;
}

export function formatInstallmentTag(f: FixedExpense, mKey?: string): string | null {
  const parts: string[] = [];
  if (mKey && f.termMonths && f.startMonth) {
    const num = calcFixedInstallmentNumber(f, mKey);
    if (num !== null) {
      parts.push(`Cuota ${num}/${f.termMonths}`);
    }
  } else if (f.termMonths) {
    parts.push(`${f.termMonths} cuotas`);
  }
  if (f.installment) {
    if (!f.installment.withInterest || !f.installment.tea || f.installment.tea <= 0) {
      parts.push('sin int.');
    } else {
      const teaStr = Number(f.installment.tea.toFixed(1));
      parts.push(`TEA ${teaStr}%`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function formatInstallmentTxDesc(f: FixedExpense, mKey: string): string {
  if (f.installment) {
    const tag = formatInstallmentTag(f, mKey);
    return tag ? `${f.name} (${tag})` : f.name;
  }
  return f.name;
}

export function getDuplicateFixedIds(fixedExpenses: FixedExpense[]): Set<string> {
  const groups = new Map<string, string[]>();
  for (const f of fixedExpenses) {
    if (f.active === false) continue;
    const key = `${f.name.trim().toLowerCase()}|${round2(numVal(f.amount))}|${f.dueDay ?? ''}|${f.category}`;
    const list = groups.get(key) ?? [];
    list.push(f.id);
    groups.set(key, list);
  }
  const dups = new Set<string>();
  for (const ids of groups.values()) {
    if (ids.length > 1) {
      for (const id of ids) dups.add(id);
    }
  }
  return dups;
}
