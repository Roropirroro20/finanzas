import { calcInstallmentFromTea } from './calculations';
import { round2 } from './format';

export const AUTH_DUE_INTERNET_AMOUNT = 110;
export const AUTH_INSTALLMENT_PRINCIPAL = 1797;
export const AUTH_INSTALLMENT_TEA = 38.5;

export type AuthInstallmentTerm = 3 | 6 | 12;

export interface AuthPreviewMonth {
  id: string;
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
  incPct: number;
  expPct: number;
}

export const AUTH_PREVIEW_MONTHS: readonly AuthPreviewMonth[] = [
  { id: 'jul', label: 'Jul', fullLabel: 'Jul. 2026', income: 3400, expense: 2140.5, incPct: 68, expPct: 43 },
  { id: 'ago', label: 'Ago', fullLabel: 'Ago. 2026', income: 3650, expense: 2480.0, incPct: 74, expPct: 50 },
  { id: 'set', label: 'Set', fullLabel: 'Set. 2026', income: 3550, expense: 2230.2, incPct: 71, expPct: 45 },
  { id: 'oct', label: 'Oct', fullLabel: 'Oct. 2026', income: 3900, expense: 2590.8, incPct: 82, expPct: 54 },
  { id: 'nov', label: 'Nov', fullLabel: 'Nov. 2026', income: 3800, expense: 2110.0, incPct: 79, expPct: 44 },
  { id: 'dic', label: 'Dic', fullLabel: 'Dic. 2026', income: 4150, expense: 1664.4, incPct: 94, expPct: 39 },
];

export const AUTH_DEFAULT_MONTH_INDEX = 5;

export interface AuthPreviewSummary {
  id: string;
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
  balance: number;
  surplusPct: number;
  incPct: number;
  expPctAdjusted: number;
}

export function calcAuthPreviewSummary(
  monthIndex: number,
  internetPaid: boolean
): AuthPreviewSummary {
  const safeIdx = Math.max(0, Math.min(AUTH_PREVIEW_MONTHS.length - 1, monthIndex));
  const m = AUTH_PREVIEW_MONTHS[safeIdx];
  const expense = round2(m.expense + (internetPaid ? AUTH_DUE_INTERNET_AMOUNT : 0));
  const balance = round2(m.income - expense);
  const surplusPct = m.income > 0 ? Math.round((balance / m.income) * 100) : 0;
  const expPctAdjusted = Math.min(96, m.expPct + (internetPaid ? 4 : 0));

  return {
    id: m.id,
    label: m.label,
    fullLabel: m.fullLabel,
    income: m.income,
    expense,
    balance,
    surplusPct,
    incPct: m.incPct,
    expPctAdjusted,
  };
}

export interface AuthInstallmentPreview {
  monthlyPayment: number;
  totalPayable: number;
  totalInterest: number;
  teaPct: number;
  months: AuthInstallmentTerm;
  withInterest: boolean;
  currentInstallment: number;
}

export function calcAuthInstallmentPreview(
  term: AuthInstallmentTerm,
  withInterest: boolean
): AuthInstallmentPreview {
  const plan = calcInstallmentFromTea(
    AUTH_INSTALLMENT_PRINCIPAL,
    term,
    withInterest ? AUTH_INSTALLMENT_TEA : 0
  );
  const monthlyPayment = plan?.monthlyPayment ?? round2(AUTH_INSTALLMENT_PRINCIPAL / term);
  const totalPayable = plan?.totalPayable ?? AUTH_INSTALLMENT_PRINCIPAL;
  const totalInterest = plan?.totalInterest ?? 0;
  const teaPct = withInterest ? (plan?.teaPct ?? AUTH_INSTALLMENT_TEA) : 0;

  return {
    monthlyPayment,
    totalPayable,
    totalInterest,
    teaPct,
    months: term,
    withInterest,
    currentInstallment: term === 3 ? 1 : 2,
  };
}
