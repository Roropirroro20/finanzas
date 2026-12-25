import { getCat, getMethod } from './constants';
import { todayStr } from './dates';
import type { Transaction } from '../types/finance';

export function round2(n: number): number {
  const val = Number(n);
  if (!Number.isFinite(val)) return 0;
  const rounded = Math.round((val + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) || Math.abs(rounded) < 0.0001 ? 0 : rounded;
}

export function numVal(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
}

export function normalizeZero(n: number): number {
  return Math.abs(n) < 0.005 ? 0 : n;
}

export function fmt(n: number): string {
  const clean = normalizeZero(numVal(n));
  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(clean);
}

export function fmt0(n: number): string {
  return new Intl.NumberFormat('es-PE', {
    maximumFractionDigits: 0,
  }).format(Math.round(normalizeZero(numVal(n))));
}

export function fmtShort(n: number): string {
  const a = Math.abs(numVal(n));
  if (a >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(normalizeZero(numVal(n))));
}

export function splitCurrency(n: number): { isNeg: boolean; intPart: string; decPart: string } {
  const clean = normalizeZero(round2(n));
  const isNeg = clean < 0;
  const formatted = new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(clean));
  const dotIdx = formatted.lastIndexOf('.');
  if (dotIdx === -1) return { isNeg, intPart: formatted, decPart: '.00' };
  return {
    isNeg,
    intPart: formatted.slice(0, dotIdx),
    decPart: formatted.slice(dotIdx),
  };
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function exportTransactionsCSV(transactions: Transaction[]): boolean {
  if (transactions.length === 0) return false;
  const header = [
    'Fecha', 'Tipo', 'Categoria', 'Descripcion', 'Metodo',
    'Moneda', 'MontoOriginal', 'TipoCambio', 'EsFijo', 'MontoPEN',
  ];
  const rows: Array<Array<string | number>> = [header];
  [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((t) => {
      rows.push([
        t.date,
        t.isCardPayment ? 'Pago tarjeta' : t.type === 'in' ? 'Ingreso' : 'Egreso',
        t.isCardPayment ? 'Tarjeta' : getCat(t.category).name,
        (t.description ?? '').replace(/"/g, '""'),
        t.method ? getMethod(t.method).name : '',
        t.currency ?? 'PEN',
        t.origAmount ?? '',
        t.fxRate ?? '',
        t.fixedId ? 'Si' : 'No',
        t.amount,
      ]);
    });
  const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finanzas_${todayStr()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}
