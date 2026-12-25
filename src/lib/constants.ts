import type { CategoryDef, FinanceState, MethodDef } from '../types/finance';

export const CATEGORIES_OUT: CategoryDef[] = [
  { id: 'comida', name: 'Comida', icon: '🍽️', color: '#E07A53' },
  { id: 'transporte', name: 'Transporte', icon: '🚌', color: '#2E9382' },
  { id: 'universidad', name: 'Universidad', icon: '📚', color: '#5E54A4' },
  { id: 'suscripciones', name: 'Suscripciones', icon: '📺', color: '#C96394' },
  { id: 'salidas', name: 'Salidas', icon: '🎉', color: '#B47F22' },
  { id: 'salud', name: 'Salud', icon: '💊', color: '#3471A6' },
  { id: 'telefono', name: 'Teléfono', icon: '📞', color: '#A68362' },
  { id: 'otros', name: 'Otros', icon: '•', color: '#7D8781' },
];

export const CATEGORIES_IN: CategoryDef[] = [
  { id: 'sueldo', name: 'Sueldo', icon: '💼', color: '#0F7A56' },
  { id: 'extra', name: 'Extra', icon: '✨', color: '#2E9382' },
  { id: 'otros_in', name: 'Otros', icon: '+', color: '#7D8781' },
];

export const ALL_CATS: CategoryDef[] = [...CATEGORIES_OUT, ...CATEGORIES_IN];

const FALLBACK_CAT: CategoryDef = { id: 'otros', name: 'Otros', icon: '•', color: '#7D8781' };

export function getCat(id: string): CategoryDef {
  return ALL_CATS.find((c) => c.id === id) ?? FALLBACK_CAT;
}

export const METHODS: MethodDef[] = [
  { id: 'efectivo', name: 'Efectivo', icon: '💵' },
  { id: 'debito', name: 'T. Débito', icon: '💳' },
  { id: 'credito', name: 'T. Crédito', icon: '🪙' },
  { id: 'yape', name: 'Yape / Plin', icon: '📲' },
  { id: 'transferencia', name: 'Transferencia', icon: '🏦' },
];

export const CARD_PAY_METHODS: MethodDef[] = METHODS.filter((m) => m.id !== 'credito');

export function getMethod(id?: string): MethodDef {
  return METHODS.find((m) => m.id === id) ?? METHODS[0];
}

export const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export const DEFAULT_BUDGET = { needs: 50, wants: 30, savings: 20 };

export function createEmptyState(): FinanceState {
  return {
    transactions: [],
    fixedExpenses: [],
    debts: [],
    monthlyGoals: [],
    goals: { generalPct: 20, specific: [] },
    settings: {
      sueldo: 1025,
      openingBalance: 0,
      fxRate: 3.75,
      budget: { ...DEFAULT_BUDGET },
    },
  };
}
