import { CARD_PAY_METHODS, METHODS } from './constants';
import type { ThemePreference, TxType } from '../types/finance';

export function getSavedMethod(type: TxType): string {
  const key = type === 'in' ? 'finanzas_last_method_in' : 'finanzas_last_method_out';
  try {
    const val = localStorage.getItem(key);
    if (val && METHODS.some((m) => m.id === val)) return val;
  } catch {
    // ignore private-mode storage restrictions
  }
  return 'efectivo';
}

export function setSavedMethod(type: TxType, method: string): void {
  const key = type === 'in' ? 'finanzas_last_method_in' : 'finanzas_last_method_out';
  try {
    if (METHODS.some((m) => m.id === method)) {
      localStorage.setItem(key, method);
    }
  } catch {
    // ignore private-mode storage restrictions
  }
}

export function getSavedCardPayMethod(): string {
  try {
    const val = localStorage.getItem('finanzas_last_cardpay_method');
    if (val && CARD_PAY_METHODS.some((m) => m.id === val)) return val;
  } catch {
    // ignore private-mode storage restrictions
  }
  return 'debito';
}

export function setSavedCardPayMethod(method: string): void {
  try {
    if (CARD_PAY_METHODS.some((m) => m.id === method)) {
      localStorage.setItem('finanzas_last_cardpay_method', method);
    }
  } catch {
    // ignore private-mode storage restrictions
  }
}

export function getSavedTheme(): ThemePreference {
  try {
    const val = localStorage.getItem('finanzas_theme');
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // ignore private-mode storage restrictions
  }
  return 'system';
}

export function setSavedTheme(theme: ThemePreference): void {
  try {
    localStorage.setItem('finanzas_theme', theme);
  } catch {
    // ignore private-mode storage restrictions
  }
}

export function getSavedPrivacy(): boolean {
  try {
    return localStorage.getItem('finanzas_privacy') === '1';
  } catch {
    // ignore private-mode storage restrictions
  }
  return false;
}

export function setSavedPrivacy(enabled: boolean): void {
  try {
    localStorage.setItem('finanzas_privacy', enabled ? '1' : '0');
  } catch {
    // ignore private-mode storage restrictions
  }
}

export function getHasSeenTour(uid: string): boolean {
  if (!uid) return false;
  try {
    return localStorage.getItem(`finanzas_has_seen_tour_${uid}`) === '1';
  } catch {
    return false;
  }
}

export function setHasSeenTour(uid: string, seen = true): void {
  if (!uid) return;
  try {
    if (seen) {
      localStorage.setItem(`finanzas_has_seen_tour_${uid}`, '1');
    } else {
      localStorage.removeItem(`finanzas_has_seen_tour_${uid}`);
    }
  } catch {
    // ignore private-mode storage restrictions
  }
}

