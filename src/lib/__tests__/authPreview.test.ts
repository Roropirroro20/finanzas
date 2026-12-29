import { describe, expect, it } from 'vitest';
import {
  AUTH_DEFAULT_MONTH_INDEX,
  AUTH_DUE_INTERNET_AMOUNT,
  AUTH_INSTALLMENT_PRINCIPAL,
  AUTH_PREVIEW_MONTHS,
  calcAuthInstallmentPreview,
  calcAuthPreviewSummary,
} from '../authPreview';
import {
  ACCORDION_SPRING,
  DRAWER_OVERLAY,
  HOVER_PRIMARY,
  PILL_LAYOUT,
  TAP_PRIMARY,
  primaryInteractiveProps,
} from '../motion';

describe('authPreview helpers', () => {
  it('computes default Dic 2026 summary accurately', () => {
    const summary = calcAuthPreviewSummary(AUTH_DEFAULT_MONTH_INDEX, false);
    expect(summary.id).toBe('dic');
    expect(summary.income).toBe(4150);
    expect(summary.expense).toBe(1664.4);
    expect(summary.balance).toBe(2485.6);
    expect(summary.surplusPct).toBe(Math.round((2485.6 / 4150) * 100));
  });

  it('adds Internet fibra amount to expense and subtracts it from balance when paid', () => {
    const unpaid = calcAuthPreviewSummary(3, false); // Oct 2026
    const paid = calcAuthPreviewSummary(3, true);
    expect(unpaid.id).toBe('oct');
    expect(paid.expense).toBeCloseTo(unpaid.expense + AUTH_DUE_INTERNET_AMOUNT, 2);
    expect(paid.balance).toBeCloseTo(unpaid.balance - AUTH_DUE_INTERNET_AMOUNT, 2);
    expect(paid.expPctAdjusted).toBe(Math.min(96, unpaid.expPctAdjusted + 4));
  });

  it('clamps out-of-range month indices safely', () => {
    const low = calcAuthPreviewSummary(-10, false);
    const high = calcAuthPreviewSummary(99, false);
    expect(low.id).toBe(AUTH_PREVIEW_MONTHS[0].id);
    expect(high.id).toBe(AUTH_PREVIEW_MONTHS[AUTH_PREVIEW_MONTHS.length - 1].id);
  });

  it('calculates interest-free installments exactly for 3, 6, and 12 months', () => {
    expect(calcAuthInstallmentPreview(3, false).monthlyPayment).toBeCloseTo(
      AUTH_INSTALLMENT_PRINCIPAL / 3,
      2
    );
    expect(calcAuthInstallmentPreview(6, false).monthlyPayment).toBe(299.5);
    expect(calcAuthInstallmentPreview(12, false).monthlyPayment).toBeCloseTo(
      AUTH_INSTALLMENT_PRINCIPAL / 12,
      2
    );
    expect(calcAuthInstallmentPreview(6, false).totalInterest).toBe(0);
  });

  it('calculates TEA interest installments higher than interest-free', () => {
    for (const term of [3, 6, 12] as const) {
      const noInt = calcAuthInstallmentPreview(term, false);
      const withInt = calcAuthInstallmentPreview(term, true);
      expect(withInt.withInterest).toBe(true);
      expect(withInt.teaPct).toBeGreaterThan(0);
      expect(withInt.totalInterest).toBeGreaterThan(0);
      expect(withInt.monthlyPayment).toBeGreaterThan(noInt.monthlyPayment);
      expect(withInt.totalPayable).toBeGreaterThan(noInt.totalPayable);
    }
  });
});

describe('motion tokens', () => {
  it('exports expected unified presets and reduced-motion guard', () => {
    expect(TAP_PRIMARY.scale).toBe(0.96);
    expect(HOVER_PRIMARY.y).toBeLessThan(0);
    expect(PILL_LAYOUT.type).toBe('spring');
    expect(ACCORDION_SPRING.type).toBe('spring');
    expect(DRAWER_OVERLAY.transition.type).toBe('spring');

    const active = primaryInteractiveProps(false, false);
    expect(active.whileHover).toEqual(HOVER_PRIMARY);
    expect(active.whileTap).toEqual(TAP_PRIMARY);

    const reduced = primaryInteractiveProps(true, false);
    expect(reduced.whileHover).toBeUndefined();
    expect(reduced.whileTap).toBeUndefined();

    const disabled = primaryInteractiveProps(false, true);
    expect(disabled.whileHover).toBeUndefined();
    expect(disabled.whileTap).toBeUndefined();
  });
});
