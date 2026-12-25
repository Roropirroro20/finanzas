import { DAYS, MONTHS } from './constants';
import type { Transaction } from '../types/finance';

export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function realMonthKey(now: Date = new Date()): string {
  return monthKey(now);
}

export function addMonthsKey(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monthKey(d);
}

export function todayDate(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function todayStr(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function parseLocalDate(str?: string | null): Date | null {
  if (!str || typeof str !== 'string') return null;
  const parts = str.split('-').map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function diffDays(a: Date, b: Date): number {
  const da = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const db = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((da - db) / 86_400_000);
}

export function daysInMonth(year: number, monthIdx: number): number {
  return new Date(year, monthIdx + 1, 0).getDate();
}

export function clampDueDay(year: number, monthIdx: number, day: number): number {
  const parsed = parseInt(String(day), 10);
  const safe = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  return Math.max(1, Math.min(safe, daysInMonth(year, monthIdx)));
}

export function dateStrForMonth(monthDate: Date, preferredDay: number | null = null, now: Date = new Date()): string {
  if (monthKey(monthDate) === realMonthKey(now)) return todayStr(now);
  const y = monthDate.getFullYear();
  const m = monthDate.getMonth();
  const d = clampDueDay(y, m, preferredDay ?? now.getDate());
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function txMonth(t: Pick<Transaction, 'date'> | null | undefined): string {
  return t && typeof t.date === 'string' ? t.date.substring(0, 7) : '';
}

export function fdShort(dstr: string): string {
  const [, m, d] = dstr.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${d} ${MONTHS[mIdx].substring(0, 3)}`;
}

export function fdLong(dstr: string): string {
  const dt = parseLocalDate(dstr);
  if (!dt) return dstr;
  const [, m, d] = dstr.split('-');
  return `${DAYS[dt.getDay()]} ${d} de ${MONTHS[Number(m) - 1]}`;
}

export function formatMonthShort(d: Date): string {
  return `${MONTHS[d.getMonth()].substring(0, 3)}. ${d.getFullYear()}`;
}

export function formatMonthFull(d: Date): string {
  const name = MONTHS[d.getMonth()];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${d.getFullYear()}`;
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}
