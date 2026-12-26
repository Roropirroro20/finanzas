import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../constants';
import {
  avgRecent,
  calcCategoryGoalPacing,
  calcFixedInstallmentNumber,
  calcFixedRemain,
  calcHealthScore,
  calcInstallmentFromTea,
  calcInstallmentFromTotal,
  calcMonthSummary,
  carryOverInto,
  fixedAppliesToMonth,
  fixedPenAmount,
  formatInstallmentTag,
  formatInstallmentTxDesc,
  getCategoryBreakdown,
  getDueStatus,
  getDuplicateFixedIds,
  getFrequentTemplates,
  getPreviousMonthGoalsToCopy,
  getRecommendations,
  getTwelveMonthCumulative,
  getUpcomingItems,
  isDebtSettledInMonth,
  isDebtVisibleInMonth,
  normalizeState,
  spentInCatMonth,
  sumBy,
} from '../calculations';
import { clampDueDay, dateStrForMonth, parseLocalDate } from '../dates';
import { fmt, round2, splitCurrency } from '../format';

describe('format & rounding', () => {
  it('avoids floating point drift and -0.00', () => {
    const val = round2(10.1 + 20.2 - 30.3);
    expect(val).toBe(0);
    expect(Object.is(val, -0)).toBe(false);
    expect(fmt(-0.0001)).toBe('0.00');
  });

  it('splits currency into integer and subtle decimals', () => {
    expect(splitCurrency(1234.5)).toEqual({ isNeg: false, intPart: '1,234', decPart: '.50' });
    expect(splitCurrency(-42.05)).toEqual({ isNeg: true, intPart: '42', decPart: '.05' });
    expect(splitCurrency(0)).toEqual({ isNeg: false, intPart: '0', decPart: '.00' });
  });
});

describe('local date parsing (UTC-5 safe)', () => {
  it('parses YYYY-MM-DD in local time without shifting day back', () => {
    const d = parseLocalDate('2026-08-15');
    expect(d).not.toBeNull();
    expect(d!.getFullYear()).toBe(2026);
    expect(d!.getMonth()).toBe(7);
    expect(d!.getDate()).toBe(15);
  });

  it('clamps due days for February normal and leap years', () => {
    expect(clampDueDay(2026, 1, 31)).toBe(28);
    expect(clampDueDay(2024, 1, 31)).toBe(29);
    const now = new Date(2026, 11, 25);
    expect(dateStrForMonth(new Date(2026, 1, 1), 31, now)).toBe('2026-02-28');
    expect(dateStrForMonth(new Date(2026, 11, 1), 5, now)).toBe('2026-12-25');
  });
});

describe('independent monthly balance vs discrete historical cumulative', () => {
  it('shows S/ 0.00 balance in empty next month while keeping fixed expenses and historical cumulative', () => {
    const state = createEmptyState();
    state.settings.openingBalance = 500;
    state.transactions = [
      { id: '1', date: '2026-12-05', type: 'in', amount: 2000, category: 'sueldo' },
      { id: '2', date: '2026-12-10', type: 'out', amount: 800, category: 'comida' },
    ];
    state.fixedExpenses = [
      { id: 'f1', name: 'Internet', amount: 100, dueDay: 10, category: 'telefono', createdMonth: '2026-12', active: true },
    ];

    const decSummary = calcMonthSummary(state, new Date(2026, 11, 1), new Date(2026, 11, 25));
    expect(decSummary.monthBalance).toBe(1200);
    expect(decSummary.historicalCumulative).toBe(1700); // 500 opening + 1200

    const janSummary = calcMonthSummary(state, new Date(2027, 0, 1), new Date(2026, 11, 25));
    expect(janSummary.monthIncome).toBe(0);
    expect(janSummary.monthExpense).toBe(0);
    expect(janSummary.monthBalance).toBe(0); // independiente!
    expect(janSummary.carryBeforeMonth).toBe(1700);
    expect(janSummary.historicalCumulative).toBe(1700);
    expect(janSummary.totalFixedPlanned).toBe(100); // fijos siguen visibles
  });

  it('aligns 12-month cumulative line with historicalCumulative', () => {
    const state = createEmptyState();
    state.settings.openingBalance = 300;
    state.transactions = [
      { id: 'a', date: '2024-06-10', type: 'in', amount: 400, category: 'sueldo' }, // older than 12m
      { id: 'b', date: '2026-11-01', type: 'in', amount: 1000, category: 'sueldo' },
      { id: 'c', date: '2026-11-05', type: 'out', amount: 250, category: 'comida' },
      { id: 'd', date: '2026-12-01', type: 'in', amount: 1200, category: 'sueldo' },
      { id: 'e', date: '2026-12-05', type: 'out', amount: 300, category: 'comida', method: 'credito' },
      { id: 'f', date: '2026-12-20', type: 'out', amount: 300, category: 'otros', isCardPayment: true },
    ];
    const dec = new Date(2026, 11, 1);
    const line = getTwelveMonthCumulative(state, dec);
    const summary = calcMonthSummary(state, dec, new Date(2026, 11, 25));
    expect(line.values[line.values.length - 1]).toBe(summary.historicalCumulative);
    expect(summary.historicalCumulative).toBe(2350); // 300 + 400 + 750 + 900
  });
});

describe('credit card payments without double counting', () => {
  it('excludes isCardPayment from expenses, carry, categories, and monthly goals', () => {
    const state = createEmptyState();
    state.transactions = [
      { id: '1', date: '2026-12-01', type: 'in', amount: 1500, category: 'sueldo' },
      { id: '2', date: '2026-12-03', type: 'out', amount: 220, category: 'comida', method: 'credito' },
      { id: '3', date: '2026-12-05', type: 'out', amount: 80, category: 'transporte', method: 'debito' },
      { id: '4', date: '2026-12-15', type: 'out', amount: 150, category: 'otros', method: 'yape', isCardPayment: true },
    ];
    const dec = new Date(2026, 11, 1);
    const summary = calcMonthSummary(state, dec, new Date(2026, 11, 25));
    expect(summary.monthExpense).toBe(300);
    expect(summary.monthBalance).toBe(1200);
    expect(summary.creditSpent).toBe(220);
    expect(summary.creditPaid).toBe(150);
    expect(summary.creditPending).toBe(70);
    expect(summary.debitSpent).toBe(80);
    expect(sumBy(state.transactions, 'out')).toBe(300);
    expect(carryOverInto(state, new Date(2027, 0, 1))).toBe(1200);
    expect(spentInCatMonth(state.transactions, 'otros', '2026-12')).toBe(0);
    expect(getCategoryBreakdown(state.transactions, 300).map((c) => c.categoryId)).toEqual([
      'comida',
      'transporte',
    ]);
  });
});

describe('fixed expenses, debts, and upcoming items', () => {
  it('calculates remaining term installments accurately and respects USD FX', () => {
    const fx = {
      id: 'f1',
      name: 'Cuota',
      amount: 100,
      dueDay: 15,
      category: 'otros',
      termMonths: 3,
      startMonth: '2026-10',
      createdMonth: '2026-10',
      active: true,
    };
    expect(fixedAppliesToMonth(fx, '2026-09')).toBe(false);
    expect(fixedAppliesToMonth(fx, '2026-10')).toBe(true);
    expect(fixedAppliesToMonth(fx, '2026-12')).toBe(true);
    expect(fixedAppliesToMonth(fx, '2027-01')).toBe(false);
    expect(calcFixedRemain(fx, '2026-09', false)).toBe(3);
    expect(calcFixedRemain(fx, '2026-10', false)).toBe(3);
    expect(calcFixedRemain(fx, '2026-10', true)).toBe(2);
    expect(calcFixedRemain(fx, '2026-12', false)).toBe(1);
    expect(calcFixedRemain(fx, '2026-12', true)).toBe(0);
    expect(fixedPenAmount({ ...fx, currency: 'USD', origAmount: 10, amount: 37 }, 3.85)).toBe(38.5);
  });

  it('detects same-month overdue bills and excludes future-month debts from upcoming', () => {
    const now = new Date(2026, 11, 20, 12, 0, 0);
    expect(getDueStatus(new Date(2026, 11, 5), '2026-12', now)).toEqual({
      level: 'overdue',
      label: 'venció hace 15 d',
    });
    expect(getDueStatus(new Date(2026, 11, 20), '2026-12', now)).toEqual({
      level: 'soon',
      label: 'vence hoy',
    });
    expect(getDueStatus(new Date(2026, 11, 22), '2026-12', now)).toEqual({
      level: 'soon',
      label: 'en 2 días',
    });

    const state = createEmptyState();
    state.fixedExpenses = [
      { id: 'fx1', name: 'Luz', amount: 80, dueDay: 25, category: 'otros', createdMonth: '2026-12', active: true },
    ];
    state.debts = [
      { id: 'd1', person: 'Banco', amount: 200, direction: 'owe', dueDate: '2026-12-10', createdMonth: '2026-12', settled: false },
      { id: 'd2', person: 'Amigo futuro', amount: 300, direction: 'owe', dueDate: '2027-02-02', createdMonth: '2026-12', settled: false },
    ];
    const upcoming = getUpcomingItems(state, new Date(2026, 11, 1), now);
    expect(upcoming.map((u) => u.id)).toEqual(['d1', 'fx1']); // excludes d2!
  });

  it('keeps historical debt status accurate across months', () => {
    const d = {
      id: 'd1',
      person: 'Juan',
      amount: 100,
      direction: 'owe' as const,
      createdMonth: '2026-05',
      settled: true,
      settledMonth: '2026-07',
    };
    expect(isDebtVisibleInMonth(d, '2026-04')).toBe(false);
    expect(isDebtVisibleInMonth(d, '2026-06')).toBe(true);
    expect(isDebtSettledInMonth(d, '2026-06')).toBe(false);
    expect(isDebtVisibleInMonth(d, '2026-07')).toBe(true);
    expect(isDebtSettledInMonth(d, '2026-07')).toBe(true);
    expect(isDebtVisibleInMonth(d, '2026-08')).toBe(false);
  });
});

describe('analytics, quick templates, pacing, and copy goals', () => {
  it('excludes zero-income months in avgRecent(in) and falls back to current month', () => {
    const state = createEmptyState();
    state.transactions = [
      { id: '1', date: '2026-10-10', type: 'out', amount: 50, category: 'comida' },
      { id: '2', date: '2026-11-05', type: 'in', amount: 1400, category: 'sueldo' },
    ];
    expect(avgRecent(state, new Date(2026, 11, 1), 'in')).toEqual({
      avg: 1400,
      n: 1,
      includesCurrent: false,
    });

    state.transactions = [{ id: '3', date: '2026-12-01', type: 'in', amount: 1000, category: 'sueldo' }];
    expect(avgRecent(state, new Date(2026, 11, 1), 'in')).toEqual({
      avg: 1000,
      n: 1,
      includesCurrent: true,
    });
  });

  it('computes health score using planned fixed expenses', () => {
    const state = createEmptyState();
    state.transactions = [{ id: '1', date: '2026-12-01', type: 'in', amount: 2000, category: 'sueldo' }];
    state.fixedExpenses = [
      { id: 'f1', name: 'Alquiler', amount: 1200, dueDay: 28, category: 'otros', createdMonth: '2026-12', active: true },
    ];
    const summary = calcMonthSummary(state, new Date(2026, 11, 1), new Date(2026, 11, 5));
    const health = calcHealthScore(summary);
    // 45 (saveRate 100% -> 45) + 0 (fixedRatio 1200/2000 = 0.6 -> 0) + 20 (debt 0) = 65
    expect(health.score).toBe(65);
    expect(health.tone).toBe('amber');
  });

  it('ranks frequent templates excluding fixed, debt, and card payments', () => {
    const txs = [
      { id: '1', date: '2026-12-01', type: 'out' as const, amount: 12, category: 'comida', description: 'Almuerzo', method: 'yape', createdAt: 10 },
      { id: '2', date: '2026-12-02', type: 'out' as const, amount: 15, category: 'comida', description: 'almuerzo', method: 'debito', createdAt: 20 },
      { id: '3', date: '2026-12-03', type: 'out' as const, amount: 4, category: 'transporte', description: 'Pasaje', method: 'efectivo', createdAt: 15 },
      { id: '4', date: '2026-12-04', type: 'out' as const, amount: 40, category: 'suscripciones', description: 'Netflix', fixedId: 'fx1', createdAt: 30 },
      { id: '5', date: '2026-12-05', type: 'out' as const, amount: 100, category: 'otros', description: 'Pago TC', isCardPayment: true, createdAt: 40 },
    ];
    const tpls = getFrequentTemplates(txs, 'out');
    expect(tpls.length).toBe(2);
    expect(tpls[0].description).toBe('almuerzo');
    expect(tpls[0].count).toBe(2);
    expect(tpls[0].amount).toBe(15);
  });

  it('calculates category goal pacing and finds previous month goals to copy', () => {
    const now = new Date(2026, 11, 15, 12, 0, 0); // day 15 of 31 -> 48%
    const pacing = calcCategoryGoalPacing(300, 500, new Date(2026, 11, 1), now);
    expect(pacing.pct).toBe(60);
    expect(pacing.pacingPct).toBe(48);
    expect(pacing.aheadOfPace).toBe(true);
    expect(pacing.remaining).toBe(200);
    expect(pacing.daysLeft).toBe(17);

    const goals = [
      { id: 'g1', category: 'comida', limit: 400, month: '2026-11' },
      { id: 'g2', category: 'salidas', limit: 150, month: '2026-11' },
      { id: 'g3', category: 'comida', limit: 450, month: '2026-12' },
    ];
    const toCopy = getPreviousMonthGoalsToCopy(goals, '2026-12');
    expect(toCopy.map((g) => g.category)).toEqual(['salidas']);
  });
});

describe('installment purchases (sistema francés & sin intereses)', () => {
  it('calculates interest-free installments with exact division, cent rounding, and custom terms', () => {
    const exact = calcInstallmentFromTea(1200, 6, 0);
    expect(exact).toEqual({
      principal: 1200,
      months: 6,
      withInterest: false,
      teaPct: 0,
      temPct: 0,
      monthlyPayment: 200,
      totalPayable: 1200,
      totalInterest: 0,
    });

    const rounded = calcInstallmentFromTea(1000, 3, 0);
    expect(rounded).not.toBeNull();
    expect(rounded!.monthlyPayment).toBe(333.33);
    expect(rounded!.totalPayable).toBe(1000);
    expect(rounded!.totalInterest).toBe(0);
    expect(rounded!.withInterest).toBe(false);

    const custom = calcInstallmentFromTea(900, 9, 0);
    expect(custom).not.toBeNull();
    expect(custom!.monthlyPayment).toBe(100);
    expect(custom!.months).toBe(9);
  });

  it('calculates French-amortization installments from TEA', () => {
    const plan = calcInstallmentFromTea(1200, 12, 40);
    expect(plan).not.toBeNull();
    expect(plan!.withInterest).toBe(true);
    expect(plan!.teaPct).toBe(40);
    expect(plan!.temPct).toBeCloseTo(2.84, 2);
    expect(plan!.monthlyPayment).toBe(119.43);
    expect(plan!.totalPayable).toBe(1433.16);
    expect(plan!.totalInterest).toBe(233.16);

    const highTea = calcInstallmentFromTea(2000, 6, 60);
    expect(highTea).not.toBeNull();
    expect(highTea!.totalInterest).toBeGreaterThan(0);
    expect(highTea!.totalPayable).toBe(round2(highTea!.monthlyPayment * 6));
    expect(highTea!.totalInterest).toBe(round2(highTea!.totalPayable - 2000));
  });

  it('solves implied TEA from total payable and handles total <= principal', () => {
    const solved = calcInstallmentFromTotal(1200, 12, 1433.16);
    expect(solved).not.toBeNull();
    expect(solved!.withInterest).toBe(true);
    expect(solved!.monthlyPayment).toBe(119.43);
    expect(solved!.totalInterest).toBe(233.16);
    expect(Math.abs(solved!.teaPct - 40)).toBeLessThanOrEqual(0.1);

    const noInt = calcInstallmentFromTotal(1000, 6, 950);
    expect(noInt).toEqual({
      principal: 1000,
      months: 6,
      withInterest: false,
      teaPct: 0,
      temPct: 0,
      monthlyPayment: 166.67,
      totalPayable: 1000,
      totalInterest: 0,
    });
  });

  it('returns null for invalid installment inputs', () => {
    expect(calcInstallmentFromTea(1000, 1, 0)).toBeNull();
    expect(calcInstallmentFromTea(1000, 3.5, 20)).toBeNull();
    expect(calcInstallmentFromTea(0, 6, 20)).toBeNull();
    expect(calcInstallmentFromTotal(0, 6, 100)).toBeNull();
    expect(calcInstallmentFromTotal(1000, 1, 1200)).toBeNull();
  });

  it('formats installment numbers, labels, upcoming notes, ID dedupe, and duplicates', () => {
    const noIntFixed = {
      id: 'i1',
      name: 'Laptop',
      amount: 200,
      dueDay: 15,
      category: 'compras',
      method: 'credito',
      termMonths: 6,
      startMonth: '2026-12',
      createdMonth: '2026-12',
      active: true,
      installment: {
        principal: 1200,
        totalPayable: 1200,
        totalInterest: 0,
        tea: 0,
        withInterest: false,
      },
    };
    const teaFixed = {
      ...noIntFixed,
      id: 'i2',
      name: 'Celular',
      amount: 119.34,
      installment: {
        principal: 1200,
        totalPayable: 1432.08,
        totalInterest: 232.08,
        tea: 45,
        withInterest: true,
      },
    };
    expect(calcFixedInstallmentNumber(noIntFixed, '2026-11')).toBeNull();
    expect(calcFixedInstallmentNumber(noIntFixed, '2026-12')).toBe(1);
    expect(calcFixedInstallmentNumber(noIntFixed, '2027-05')).toBe(6);
    expect(calcFixedInstallmentNumber(noIntFixed, '2027-06')).toBeNull();
    expect(formatInstallmentTag(noIntFixed, '2026-12')).toBe('Cuota 1/6 · sin int.');
    expect(formatInstallmentTag(teaFixed, '2027-01')).toBe('Cuota 2/6 · TEA 45%');
    expect(formatInstallmentTxDesc(noIntFixed, '2026-12')).toBe('Laptop (Cuota 1/6 · sin int.)');
    expect(formatInstallmentTxDesc(teaFixed, '2027-01')).toBe('Celular (Cuota 2/6 · TEA 45%)');

    const regularFixed = {
      id: 'r1',
      name: 'Internet',
      amount: 100,
      dueDay: 10,
      category: 'telefono',
      createdMonth: '2026-12',
      active: true,
    };
    expect(formatInstallmentTxDesc(regularFixed, '2026-12')).toBe('Internet');

    const state = createEmptyState();
    state.fixedExpenses = [noIntFixed, teaFixed, regularFixed];
    state.transactions = [
      { id: 'tx1', date: '2026-12-15', type: 'out', amount: 200, category: 'compras', fixedId: 'i1' },
    ];
    const upcoming = getUpcomingItems(state, new Date(2026, 11, 1), new Date(2026, 11, 5));
    expect(upcoming.map((u) => u.id)).toEqual(['r1', 'i2']);
    expect(upcoming.find((u) => u.id === 'i2')?.note).toBe('Cuota 1/6 · TEA 45%');
    expect(upcoming.find((u) => u.id === 'r1')?.note).toBeNull();

    // ID dedupe in normalizeState preserves distinct IDs with same name
    const dupA = { id: 'c1', name: 'Celular', amount: 150, dueDay: 20, category: 'telefono', createdMonth: '2026-12', active: true };
    const dupB = { id: 'c2', name: 'celular', amount: 150, dueDay: 20, category: 'telefono', createdMonth: '2026-12', active: true };
    const normalized = normalizeState({ fixedExpenses: [dupA, dupA, dupB, regularFixed] });
    expect(normalized.fixedExpenses.map((f) => f.id)).toEqual(['c1', 'c2', 'r1']);

    const dups = getDuplicateFixedIds(normalized.fixedExpenses);
    expect([...dups].sort()).toEqual(['c1', 'c2']);
  });
});

describe('privacy mode masking', () => {
  it('masks currency values inside recommendations when privacyMode is enabled', () => {
    const state = createEmptyState();
    state.transactions = [
      { id: '1', date: '2026-12-01', type: 'in', amount: 3000, category: 'sueldo' },
      { id: '2', date: '2026-12-04', type: 'out', amount: 500, category: 'comida', method: 'credito' },
    ];
    state.debts = [
      { id: 'd1', person: 'Banco', amount: 600, direction: 'owe', createdMonth: '2026-12', settled: false },
    ];
    const dec = new Date(2026, 11, 1);
    const svA = { avg: 2500, n: 1, includesCurrent: true };

    const visibleRecs = getRecommendations(state, dec, 3000, svA, false);
    const visibleText = visibleRecs.map((r) => `${r.title} ${r.text}`).join(' ');
    expect(visibleText).toMatch(/S\/ 500\.00/);
    expect(visibleText).toMatch(/S\/ 600\.00/);

    const hiddenRecs = getRecommendations(state, dec, 3000, svA, true);
    const hiddenText = hiddenRecs.map((r) => `${r.title} ${r.text}`).join(' ');
    expect(hiddenText).toContain('S/ ••••');
    expect(hiddenText).not.toMatch(/S\/\s*\d/);
  });
});
