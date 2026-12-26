export type Currency = 'PEN' | 'USD';
export type TxType = 'in' | 'out';
export type DebtDirection = 'owe' | 'owed';
export type DebtPhase = 'loan' | 'settle';
export type ViewId = 'inicio' | 'movimientos' | 'metas' | 'cuentas' | 'analisis' | 'ajustes';
export type SyncStatus = 'ok' | 'syncing' | 'offline';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface CategoryDef {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface MethodDef {
  id: string;
  name: string;
  icon: string;
}

export interface Transaction {
  id: string;
  amount: number;
  type: TxType;
  category: string;
  date: string; // YYYY-MM-DD
  description?: string;
  method?: string;
  currency?: Currency;
  origAmount?: number | null;
  fxRate?: number | null;
  fixedId?: string | null;
  debtId?: string | null;
  debtPhase?: DebtPhase | null;
  isCardPayment?: boolean;
  createdAt?: number;
}

export interface FixedInstallmentInfo {
  principal: number;
  totalPayable: number;
  totalInterest: number;
  tea: number | null;
  withInterest: boolean;
}

export interface FixedExpense {
  id: string;
  name: string;
  amount: number;
  dueDay: number | null;
  category: string;
  method?: string;
  currency?: Currency;
  origAmount?: number | null;
  fxRate?: number | null;
  termMonths?: number | null;
  startMonth?: string | null; // YYYY-MM
  createdMonth?: string; // YYYY-MM
  active?: boolean;
  installment?: FixedInstallmentInfo | null;
}

export interface Debt {
  id: string;
  person: string;
  amount: number;
  direction: DebtDirection;
  dueDate?: string | null; // YYYY-MM-DD
  note?: string;
  currency?: Currency;
  origAmount?: number | null;
  fxRate?: number | null;
  settled?: boolean;
  createdMonth?: string; // YYYY-MM
  createdDate?: string; // YYYY-MM-DD
  settledMonth?: string | null; // YYYY-MM
}

export interface MonthlyGoal {
  id: string;
  category: string;
  limit: number;
  month: string; // YYYY-MM
}

export interface SpecificGoal {
  id: string;
  name: string;
  target: number;
  current: number;
  currency?: Currency;
  origTarget?: number | null;
  origCurrent?: number | null;
  fxRate?: number | null;
}

export interface BudgetSplit {
  needs: number;
  wants: number;
  savings: number;
}

export interface FinanceSettings {
  sueldo: number;
  openingBalance: number;
  fxRate: number;
  budget: BudgetSplit;
  tutorialSeen?: boolean;
}

export interface FinanceState {
  transactions: Transaction[];
  fixedExpenses: FixedExpense[];
  debts: Debt[];
  monthlyGoals: MonthlyGoal[];
  goals: {
    generalPct: number;
    specific: SpecificGoal[];
  };
  settings: FinanceSettings;
}

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'default' | 'ok' | 'warn' | 'bad';
}

export interface FrequentTemplate {
  count: number;
  lastStamp: number;
  description: string;
  category: string;
  method: string;
  amount: number;
  currency: Currency;
  origAmount: number | null;
}

export interface DueStatus {
  level: 'overdue' | 'soon' | 'normal';
  label: string;
}

export interface UpcomingItem {
  id: string;
  kind: 'fixed' | 'debt';
  name: string;
  amount: number;
  dueDateObj: Date | null;
  category: string | null;
  dueLabel: string;
  status: DueStatus;
  note?: string | null;
}

export interface InstallmentPlan {
  principal: number;
  months: number;
  withInterest: boolean;
  teaPct: number;
  temPct: number;
  monthlyPayment: number;
  totalPayable: number;
  totalInterest: number;
}

export interface SafeToSpendInfo {
  available: boolean;
  hasIncome: boolean;
  safeTotal: number;
  dailySafe: number;
  daysLeft: number;
  pendingFixedMonth: number;
}

export interface MonthSummary {
  monthKey: string;
  monthIncome: number;
  monthExpense: number;
  monthBalance: number;
  carryBeforeMonth: number;
  historicalCumulative: number;
  hasPriorTx: boolean;
  savePct: number;
  fixedPaid: number;
  variableSpent: number;
  totalFixedPlanned: number;
  pendingFixedMonth: number;
  creditSpent: number;
  creditPaid: number;
  creditPending: number;
  debitSpent: number;
  debtOwe: number;
  debtOwed: number;
  netDebt: number;
  safeToSpend: SafeToSpendInfo | null;
  realTxCount: number;
  totalTxCount: number;
}

export interface HealthResult {
  score: number | null;
  status: string;
  description: string;
  tone: 'green' | 'amber' | 'clay' | 'muted';
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  amount: number;
  pct: number;
}

export interface AvgResult {
  avg: number;
  n: number;
  includesCurrent: boolean;
}

export interface Recommendation {
  tone: 'good' | 'warn' | 'info';
  icon: string;
  title: string;
  text: string;
}

export interface GoalPacing {
  pct: number;
  barWidth: number;
  over: boolean;
  nearLimit: boolean;
  pacingPct: number;
  isCurrentMonth: boolean;
  dailyLeft: number;
  aheadOfPace: boolean;
  remaining: number;
  daysLeft: number;
}
