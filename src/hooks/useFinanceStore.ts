import { useCallback, useEffect, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, type User } from 'firebase/auth';
import { onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { createEmptyState } from '../lib/constants';
import {
  auth,
  getUserFinancesDocRef,
  isFirebaseConfigured,
  signOutUser,
} from '../lib/firebase';
import {
  formatInstallmentTxDesc,
  getFxRate,
  migrateCreatedMonth,
  normalizeState,
  getPreviousMonthGoalsToCopy,
} from '../lib/calculations';
import { dateStrForMonth, monthKey, realMonthKey } from '../lib/dates';
import { numVal, round2, uid } from '../lib/format';
import type {
  Currency,
  Debt,
  DebtDirection,
  FinanceSettings,
  FinanceState,
  FixedExpense,
  SpecificGoal,
  SyncStatus,
  Transaction,
  TxType,
} from '../types/finance';

export interface MovementInput {
  id?: string;
  type: TxType;
  amount: number;
  currency: Currency;
  category: string;
  method: string;
  description: string;
  date: string;
}

export interface InstallmentPurchaseInput {
  description: string;
  principal: number;
  monthlyAmount: number;
  totalPayable: number;
  totalInterest: number;
  termMonths: number;
  withInterest: boolean;
  tea: number | null;
  currency: Currency;
  category: string;
  method: string;
  date: string; // YYYY-MM-DD
  registerFirstNow: boolean;
}

export interface CardPayInput {
  id?: string;
  amount: number;
  method: string;
  description: string;
  date: string;
}

export interface FixedInput {
  id?: string;
  name: string;
  amount: number;
  currency: Currency;
  firstDate: string | null;
  dateChanged: boolean;
  termMonths: number | null;
  category: string;
  method: string;
}

export interface DebtInput {
  id?: string;
  person: string;
  amount: number;
  currency: Currency;
  direction: DebtDirection;
  dueDate: string | null;
  note: string;
}

export interface SpecificGoalInput {
  id?: string;
  name: string;
  target: number;
  current: number;
  currency: Currency;
}

function isDevDemoMode(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('preview') === 'demo';
}

export function useFinanceStore(notify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void) {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured && !isDevDemoMode());
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncEpoch, setSyncEpoch] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [state, setState] = useState<FinanceState>(() => createEmptyState());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('ok');
  const [busy, setBusy] = useState(false);

  const stateRef = useRef<FinanceState>(state);
  stateRef.current = state;
  const userRef = useRef<User | null>(user);
  userRef.current = user;
  const lastHashRef = useRef('');
  const renderedOnceRef = useRef(false);
  const busyLockRef = useRef(false);
  const devDemoRef = useRef(false);

  const retrySync = useCallback(() => {
    setError(null);
    setSyncEpoch((n) => n + 1);
  }, []);

  const persist = useCallback(
    async (next: FinanceState): Promise<boolean> => {
      if (import.meta.env.DEV && devDemoRef.current) {
        setSyncStatus('ok');
        return true;
      }
      const currentUser = userRef.current;
      if (!currentUser) return false;
      setSyncStatus('syncing');
      try {
        await setDoc(getUserFinancesDocRef(currentUser.uid), {
          transactions: next.transactions,
          fixedExpenses: next.fixedExpenses,
          debts: next.debts,
          monthlyGoals: next.monthlyGoals,
          goals: next.goals,
          settings: next.settings,
          updatedAt: serverTimestamp(),
        });
        setError(null);
        setSyncStatus('ok');
        return true;
      } catch (err) {
        console.error('Error al guardar en Firestore:', err);
        setSyncStatus('offline');
        setError('Tus cambios se conservan en pantalla, pero falló la sincronización con la nube.');
        notify('Error al guardar', 'bad');
        return false;
      }
    },
    [notify]
  );

  const mutateWithLock = useCallback(
    async (
      mutator: (curr: FinanceState) => FinanceState | null,
      successMsg?: string,
      tone: 'default' | 'ok' | 'warn' | 'bad' = 'ok'
    ): Promise<boolean> => {
      if (busyLockRef.current) return false;
      const next = mutator(stateRef.current);
      if (!next) return false;
      busyLockRef.current = true;
      setBusy(true);
      // Actualización optimista inmediata
      const hash = JSON.stringify(next);
      lastHashRef.current = hash;
      renderedOnceRef.current = true;
      stateRef.current = next;
      setState(next);
      try {
        const ok = await persist(next);
        if (ok && successMsg) notify(successMsg, tone);
        return ok;
      } finally {
        busyLockRef.current = false;
        setBusy(false);
      }
    },
    [persist, notify]
  );

  useEffect(() => {
    if (import.meta.env.DEV && isDevDemoMode()) {
      devDemoRef.current = true;
      let cancelled = false;
      void import('../lib/devPreview').then(({ getDevPreviewFixture }) => {
        if (cancelled) return;
        const fixture = getDevPreviewFixture();
        const mockUser = fixture.user as unknown as User;
        userRef.current = mockUser;
        setUser(mockUser);
        const normalized = normalizeState(fixture.state);
        stateRef.current = normalized;
        lastHashRef.current = JSON.stringify(normalized);
        renderedOnceRef.current = true;
        setState(normalized);
        setLoadingData(false);
        setError(null);
        setSyncStatus('ok');
        setAuthReady(true);
      });
      return () => {
        cancelled = true;
      };
    }

    if (!isFirebaseConfigured || !auth) return;
    getRedirectResult(auth).catch((e) => console.warn(e));

    let unsubDoc: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      if (unsubDoc) {
        unsubDoc();
        unsubDoc = null;
      }
      setUser(u);
      userRef.current = u;
      lastHashRef.current = '';
      renderedOnceRef.current = false;
      setError(null);

      if (!u) {
        const empty = createEmptyState();
        stateRef.current = empty;
        setState(empty);
        setLoadingData(false);
        setSyncStatus('ok');
        setAuthReady(true);
        return;
      }

      // Mostrar shell + skeleton inmediatamente mientras llega el primer snapshot
      setAuthReady(true);
      setLoadingData(true);
      setSyncStatus('syncing');
      unsubDoc = onSnapshot(
        getUserFinancesDocRef(u.uid),
        (snap) => {
          let loaded = snap.exists()
            ? normalizeState(snap.data() as Partial<FinanceState>)
            : createEmptyState();
          const migrated = migrateCreatedMonth(loaded);
          loaded = migrated.state;

          setSyncStatus(snap.metadata?.hasPendingWrites ? 'syncing' : 'ok');
          setLoadingData(false);
          setError(null);

          if (migrated.changed) {
            stateRef.current = loaded;
            setState(loaded);
            void persist(loaded);
            return;
          }

          const hash = JSON.stringify(loaded);
          if (renderedOnceRef.current && hash === lastHashRef.current) return;
          lastHashRef.current = hash;
          renderedOnceRef.current = true;
          stateRef.current = loaded;
          setState(loaded);
        },
        (err) => {
          console.error('Error en suscripción Firestore:', err);
          setSyncStatus('offline');
          setLoadingData(false);
          setError('Verifica tu conexión a internet o los permisos de Firestore e inténtalo nuevamente.');
          notify('Error de conexión con Firestore', 'bad');
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubDoc) unsubDoc();
    };
  }, [persist, notify, syncEpoch]);

  const saveMovement = useCallback(
    async (input: MovementInput, fallbackMonth: Date) => {
      return mutateWithLock((curr) => {
        const fx = getFxRate(curr);
        const isUsd = input.currency === 'USD';
        const origAmount = isUsd ? round2(input.amount) : null;
        const rate = isUsd ? fx : null;
        const amount = isUsd ? round2(input.amount * fx) : round2(input.amount);
        const date = input.date || dateStrForMonth(fallbackMonth);
        const description = input.description.trim();

        if (input.id) {
          const transactions = curr.transactions.map((t) =>
            t.id === input.id
              ? {
                  ...t,
                  amount,
                  type: input.type,
                  category: input.category,
                  date,
                  description,
                  method: input.method,
                  currency: input.currency,
                  origAmount,
                  fxRate: rate,
                }
              : t
          );
          return { ...curr, transactions };
        }

        const newTx: Transaction = {
          id: uid(),
          amount,
          type: input.type,
          category: input.category,
          date,
          description,
          method: input.method,
          currency: input.currency,
          origAmount,
          fxRate: rate,
          fixedId: null,
          createdAt: Date.now(),
        };
        return { ...curr, transactions: [...curr.transactions, newTx] };
      }, input.id ? 'Movimiento actualizado' : input.type === 'in' ? 'Ingreso guardado' : 'Egreso guardado');
    },
    [mutateWithLock]
  );

  const deleteMovement = useCallback(
    async (id: string) => {
      return mutateWithLock(
        (curr) => ({ ...curr, transactions: curr.transactions.filter((t) => t.id !== id) }),
        'Movimiento eliminado',
        'default'
      );
    },
    [mutateWithLock]
  );

  const saveInstallmentPurchase = useCallback(
    async (input: InstallmentPurchaseInput, fallbackMonth: Date) => {
      return mutateWithLock((curr) => {
        const fx = getFxRate(curr);
        const date = input.date || dateStrForMonth(fallbackMonth);
        const startMonth = date.slice(0, 7);
        const dueDay = parseInt(date.split('-')[2], 10);
        const isUsd = input.currency === 'USD';
        const origAmount = isUsd ? round2(input.monthlyAmount) : null;
        const rate = isUsd ? fx : null;
        const penMonthly = isUsd ? round2(input.monthlyAmount * fx) : round2(input.monthlyAmount);

        const fixedItem: FixedExpense = {
          id: uid(),
          name: input.description.trim(),
          amount: penMonthly,
          dueDay: Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 31 ? dueDay : null,
          category: input.category,
          method: input.method,
          currency: input.currency,
          origAmount,
          fxRate: rate,
          termMonths: input.termMonths,
          startMonth,
          createdMonth: startMonth,
          active: true,
          installment: {
            principal: round2(input.principal),
            totalPayable: round2(input.totalPayable),
            totalInterest: round2(input.totalInterest),
            tea: input.withInterest && input.tea !== null ? round2(input.tea) : 0,
            withInterest: input.withInterest,
          },
        };

        const fixedExpenses = [...curr.fixedExpenses, fixedItem];
        if (!input.registerFirstNow) {
          return { ...curr, fixedExpenses };
        }

        const firstTx: Transaction = {
          id: uid(),
          amount: penMonthly,
          type: 'out',
          category: input.category,
          date,
          description: formatInstallmentTxDesc(fixedItem, startMonth),
          method: input.method,
          currency: input.currency,
          origAmount,
          fxRate: rate,
          fixedId: fixedItem.id,
          createdAt: Date.now(),
        };
        return {
          ...curr,
          fixedExpenses,
          transactions: [...curr.transactions, firstTx],
        };
      }, input.registerFirstNow ? `Compra en ${input.termMonths} cuotas guardada · 1.ª cuota registrada` : `Compra en ${input.termMonths} cuotas guardada en Próximos vencimientos`);
    },
    [mutateWithLock]
  );

  const saveCardPayment = useCallback(
    async (input: CardPayInput, fallbackMonth: Date) => {
      return mutateWithLock((curr) => {
        const amount = round2(input.amount);
        const date = input.date || dateStrForMonth(fallbackMonth);
        const description = input.description.trim() || 'Pago de tarjeta de crédito';

        if (input.id) {
          const transactions = curr.transactions.map((t) =>
            t.id === input.id
              ? {
                  ...t,
                  amount,
                  type: 'out' as const,
                  category: 'otros',
                  date,
                  description,
                  method: input.method,
                  currency: 'PEN' as const,
                  origAmount: null,
                  fxRate: null,
                  fixedId: null,
                  isCardPayment: true,
                }
              : t
          );
          return { ...curr, transactions };
        }

        const newTx: Transaction = {
          id: uid(),
          amount,
          type: 'out',
          category: 'otros',
          date,
          description,
          method: input.method,
          currency: 'PEN',
          origAmount: null,
          fxRate: null,
          fixedId: null,
          isCardPayment: true,
          createdAt: Date.now(),
        };
        return { ...curr, transactions: [...curr.transactions, newTx] };
      }, input.id ? 'Pago de tarjeta actualizado' : 'Pago de tarjeta registrado');
    },
    [mutateWithLock]
  );

  const saveFixed = useCallback(
    async (input: FixedInput) => {
      let msg = 'Gasto fijo guardado';
      const ok = await mutateWithLock((curr) => {
        const fx = getFxRate(curr);
        const isUsd = input.currency === 'USD';
        const origAmount = isUsd ? round2(input.amount) : null;
        const rate = isUsd ? fx : null;
        const amount = isUsd ? round2(input.amount * fx) : round2(input.amount);

        let dueDay: number | null = null;
        let startKey: string | null = null;
        if (input.firstDate) {
          const [fy, fm, fd] = input.firstDate.split('-');
          dueDay = parseInt(fd, 10);
          startKey = `${fy}-${fm}`;
        }
        if (input.dateChanged && startKey && startKey > realMonthKey()) {
          msg = 'Guardado · corre desde el próximo mes';
        }

        if (input.id) {
          const fixedExpenses = curr.fixedExpenses.map((f) => {
            if (f.id !== input.id) return f;
            let nextCreated = f.createdMonth;
            let nextStart = f.startMonth ?? null;
            if (input.dateChanged && startKey) {
              nextCreated = startKey;
              nextStart = input.termMonths ? startKey : null;
            } else {
              if (input.termMonths && !nextStart) {
                nextStart = startKey || f.createdMonth || realMonthKey();
              }
              if (!input.termMonths) nextStart = null;
            }
            return {
              ...f,
              name: input.name.trim(),
              amount,
              dueDay,
              category: input.category,
              method: input.method,
              currency: input.currency,
              origAmount,
              fxRate: rate,
              termMonths: input.termMonths,
              createdMonth: nextCreated,
              startMonth: nextStart,
            };
          });
          return { ...curr, fixedExpenses };
        }

        const ck = startKey || realMonthKey();
        const item: FixedExpense = {
          id: uid(),
          name: input.name.trim(),
          amount,
          dueDay,
          category: input.category,
          method: input.method,
          currency: input.currency,
          origAmount,
          fxRate: rate,
          termMonths: input.termMonths,
          startMonth: input.termMonths ? ck : null,
          createdMonth: ck,
          active: true,
        };
        return { ...curr, fixedExpenses: [...curr.fixedExpenses, item] };
      });
      if (ok) notify(msg, 'ok');
      return ok;
    },
    [mutateWithLock, notify]
  );

  const deleteFixed = useCallback(
    async (id: string) => {
      return mutateWithLock(
        (curr) => ({ ...curr, fixedExpenses: curr.fixedExpenses.filter((f) => f.id !== id) }),
        'Gasto fijo eliminado',
        'default'
      );
    },
    [mutateWithLock]
  );

  const markFixedPaid = useCallback(
    async (fixedId: string, monthDate: Date) => {
      let toastMsg = '';
      const ok = await mutateWithLock((curr) => {
        const f = curr.fixedExpenses.find((x) => x.id === fixedId);
        if (!f) return null;
        const mk = monthKey(monthDate);
        const alreadyPaid = curr.transactions.some(
          (t) => !t.isCardPayment && t.type === 'out' && t.fixedId === f.id && t.date.startsWith(mk)
        );
        if (alreadyPaid) {
          notify(`${f.name} ya está pagado este mes`, 'warn');
          return null;
        }
        const fx = getFxRate(curr);
        const isUsd = f.currency === 'USD' && numVal(f.origAmount) > 0;
        const penAmt = isUsd ? round2(numVal(f.origAmount) * fx) : round2(numVal(f.amount));
        const tx: Transaction = {
          id: uid(),
          amount: penAmt,
          type: 'out',
          category: f.category,
          date: dateStrForMonth(monthDate, f.dueDay ?? null),
          description: formatInstallmentTxDesc(f, mk),
          method: f.method || 'efectivo',
          currency: f.currency ?? 'PEN',
          origAmount: f.origAmount ?? null,
          fxRate: isUsd ? fx : null,
          fixedId: f.id,
          createdAt: Date.now(),
        };
        toastMsg = `${f.name} marcado como pagado`;
        return { ...curr, transactions: [...curr.transactions, tx] };
      });
      if (ok && toastMsg) notify(toastMsg, 'ok');
      return ok;
    },
    [mutateWithLock, notify]
  );

  const syncDebtLoanList = (txs: Transaction[], debt: Debt, fallbackMonth: Date): Transaction[] => {
    const filtered = txs.filter((t) => !(t.debtId === debt.id && t.debtPhase === 'loan'));
    if (debt.direction === 'owed' && !debt.settled) {
      filtered.push({
        id: uid(),
        amount: round2(numVal(debt.amount)),
        type: 'out',
        category: 'otros',
        date: debt.createdDate || dateStrForMonth(fallbackMonth),
        description: `Préstamo a ${debt.person}`,
        method: 'efectivo',
        currency: debt.currency ?? 'PEN',
        origAmount: debt.origAmount ?? null,
        fxRate: debt.fxRate ?? null,
        debtId: debt.id,
        debtPhase: 'loan',
        createdAt: Date.now(),
      });
    }
    return filtered;
  };

  const saveDebt = useCallback(
    async (input: DebtInput, monthDate: Date) => {
      return mutateWithLock((curr) => {
        const fx = getFxRate(curr);
        const isUsd = input.currency === 'USD';
        const origAmount = isUsd ? round2(input.amount) : null;
        const rate = isUsd ? fx : null;
        const amount = isUsd ? round2(input.amount * fx) : round2(input.amount);

        let updatedDebt: Debt;
        let debts: Debt[];
        if (input.id) {
          const existing = curr.debts.find((d) => d.id === input.id);
          if (!existing) return null;
          updatedDebt = {
            ...existing,
            person: input.person.trim(),
            amount,
            direction: input.direction,
            dueDate: input.dueDate || null,
            note: input.note.trim(),
            currency: input.currency,
            origAmount,
            fxRate: rate,
          };
          debts = curr.debts.map((d) => (d.id === input.id ? updatedDebt : d));
        } else {
          updatedDebt = {
            id: uid(),
            person: input.person.trim(),
            amount,
            direction: input.direction,
            dueDate: input.dueDate || null,
            note: input.note.trim(),
            currency: input.currency,
            origAmount,
            fxRate: rate,
            settled: false,
            createdMonth: monthKey(monthDate),
            createdDate: dateStrForMonth(monthDate),
          };
          debts = [...curr.debts, updatedDebt];
        }
        const transactions = syncDebtLoanList(curr.transactions, updatedDebt, monthDate);
        return { ...curr, debts, transactions };
      }, input.direction === 'owed' ? 'Préstamo registrado · descontado del saldo' : 'Deuda guardada');
    },
    [mutateWithLock]
  );

  const toggleDebt = useCallback(
    async (id: string, settled: boolean, monthDate: Date) => {
      let msg = '';
      const ok = await mutateWithLock((curr) => {
        const d = curr.debts.find((x) => x.id === id);
        if (!d) return null;
        const updated: Debt = {
          ...d,
          settled,
          settledMonth: settled ? monthKey(monthDate) : null,
        };
        const debts = curr.debts.map((x) => (x.id === id ? updated : x));
        let transactions = curr.transactions.filter(
          (t) => !(t.debtId === id && t.debtPhase === 'settle')
        );
        const isOwe = updated.direction === 'owe';
        if (settled) {
          transactions.push({
            id: uid(),
            amount: round2(numVal(updated.amount)),
            type: isOwe ? 'out' : 'in',
            category: isOwe ? 'otros' : 'otros_in',
            date: dateStrForMonth(monthDate),
            description: `${isOwe ? 'Pago de deuda' : 'Cobro de deuda'}: ${updated.person}`,
            method: 'efectivo',
            currency: updated.currency ?? 'PEN',
            origAmount: updated.origAmount ?? null,
            fxRate: updated.fxRate ?? null,
            debtId: updated.id,
            debtPhase: 'settle',
            createdAt: Date.now(),
          });
          msg = isOwe ? 'Deuda saldada · registrada como egreso' : 'Cobrada · registrada como ingreso';
        } else {
          transactions = syncDebtLoanList(transactions, updated, monthDate);
          msg = 'Deuda reabierta · movimiento revertido';
        }
        return { ...curr, debts, transactions };
      });
      if (ok && msg) notify(msg, 'ok');
      return ok;
    },
    [mutateWithLock, notify]
  );

  const deleteDebt = useCallback(
    async (id: string) => {
      return mutateWithLock(
        (curr) => ({
          ...curr,
          debts: curr.debts.filter((d) => d.id !== id),
          transactions: curr.transactions.filter((t) => t.debtId !== id),
        }),
        'Deuda eliminada',
        'default'
      );
    },
    [mutateWithLock]
  );

  const saveCatGoal = useCallback(
    async (input: { id?: string; category: string; limit: number }, monthDate: Date) => {
      const mKey = monthKey(monthDate);
      return mutateWithLock((curr) => {
        const dup = curr.monthlyGoals.some(
          (g) => g.month === mKey && g.category === input.category && g.id !== input.id
        );
        if (dup) {
          notify('Ya tienes una meta para esa categoría este mes', 'warn');
          return null;
        }
        if (input.id) {
          return {
            ...curr,
            monthlyGoals: curr.monthlyGoals.map((g) =>
              g.id === input.id ? { ...g, category: input.category, limit: round2(input.limit) } : g
            ),
          };
        }
        return {
          ...curr,
          monthlyGoals: [
            ...curr.monthlyGoals,
            { id: uid(), category: input.category, limit: round2(input.limit), month: mKey },
          ],
        };
      }, 'Meta de gasto guardada');
    },
    [mutateWithLock, notify]
  );

  const deleteCatGoal = useCallback(
    async (id: string) => {
      return mutateWithLock(
        (curr) => ({ ...curr, monthlyGoals: curr.monthlyGoals.filter((g) => g.id !== id) }),
        'Meta eliminada',
        'default'
      );
    },
    [mutateWithLock]
  );

  const copyPrevMonthCatGoals = useCallback(
    async (targetMonthKey: string) => {
      let copied = 0;
      const ok = await mutateWithLock((curr) => {
        const toCopy = getPreviousMonthGoalsToCopy(curr.monthlyGoals, targetMonthKey);
        if (toCopy.length === 0) return null;
        copied = toCopy.length;
        const added = toCopy.map((g) => ({
          id: uid(),
          category: g.category,
          limit: round2(g.limit),
          month: targetMonthKey,
        }));
        return { ...curr, monthlyGoals: [...curr.monthlyGoals, ...added] };
      });
      if (ok && copied > 0) {
        notify(`${copied} ${copied === 1 ? 'meta copiada' : 'metas copiadas'} del mes pasado`, 'ok');
      }
      return ok;
    },
    [mutateWithLock, notify]
  );

  const saveSpecificGoal = useCallback(
    async (input: SpecificGoalInput) => {
      return mutateWithLock((curr) => {
        const fx = getFxRate(curr);
        const isUsd = input.currency === 'USD';
        const origTarget = isUsd ? round2(input.target) : null;
        const origCurrent = isUsd ? round2(input.current) : null;
        const rate = isUsd ? fx : null;
        const target = isUsd ? round2(input.target * fx) : round2(input.target);
        const current = isUsd ? round2(input.current * fx) : round2(input.current);

        if (input.id) {
          return {
            ...curr,
            goals: {
              ...curr.goals,
              specific: curr.goals.specific.map((g) =>
                g.id === input.id
                  ? { ...g, name: input.name.trim(), target, current, currency: input.currency, origTarget, origCurrent, fxRate: rate }
                  : g
              ),
            },
          };
        }
        const goal: SpecificGoal = {
          id: uid(),
          name: input.name.trim(),
          target,
          current,
          currency: input.currency,
          origTarget,
          origCurrent,
          fxRate: rate,
        };
        return {
          ...curr,
          goals: { ...curr.goals, specific: [...curr.goals.specific, goal] },
        };
      }, 'Meta de ahorro guardada');
    },
    [mutateWithLock]
  );

  const adjustSpecificGoal = useCallback(
    async (id: string, delta: number) => {
      return mutateWithLock((curr) => {
        const fx = getFxRate(curr);
        const specific = curr.goals.specific.map((g) => {
          if (g.id !== id) return g;
          const nextCurrent = Math.max(0, round2(g.current + delta));
          const origCurrent =
            g.currency === 'USD' ? round2(nextCurrent / (g.fxRate || fx)) : g.origCurrent ?? null;
          return { ...g, current: nextCurrent, origCurrent };
        });
        return { ...curr, goals: { ...curr.goals, specific } };
      }, delta >= 0 ? `+ S/ ${delta} abonados a tu meta` : `− S/ ${Math.abs(delta)} retirados de tu meta`);
    },
    [mutateWithLock]
  );

  const deleteSpecificGoal = useCallback(
    async (id: string) => {
      return mutateWithLock(
        (curr) => ({
          ...curr,
          goals: { ...curr.goals, specific: curr.goals.specific.filter((g) => g.id !== id) },
        }),
        'Meta eliminada',
        'default'
      );
    },
    [mutateWithLock]
  );

  const updateSettings = useCallback(
    async (patch: Partial<FinanceSettings>, message?: string) => {
      return mutateWithLock((curr) => {
        const nextSettings: FinanceSettings = {
          ...curr.settings,
          ...patch,
          budget: patch.budget ? { ...curr.settings.budget, ...patch.budget } : curr.settings.budget,
        };
        const nextGoals =
          patch.budget?.savings !== undefined
            ? { ...curr.goals, generalPct: patch.budget.savings }
            : curr.goals;
        return { ...curr, settings: nextSettings, goals: nextGoals };
      }, message);
    },
    [mutateWithLock]
  );

  const resetAllData = useCallback(async () => {
    return mutateWithLock(() => {
      const fresh = createEmptyState();
      fresh.settings.tutorialSeen = true;
      return fresh;
    }, 'Todos los datos fueron borrados', 'default');
  }, [mutateWithLock]);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  return {
    authReady,
    loadingData,
    error,
    retrySync,
    user,
    state,
    syncStatus,
    busy,
    saveMovement,
    deleteMovement,
    saveInstallmentPurchase,
    saveCardPayment,
    saveFixed,
    deleteFixed,
    markFixedPaid,
    saveDebt,
    toggleDebt,
    deleteDebt,
    saveCatGoal,
    deleteCatGoal,
    copyPrevMonthCatGoals,
    saveSpecificGoal,
    adjustSpecificGoal,
    deleteSpecificGoal,
    updateSettings,
    resetAllData,
    signOut,
  };
}
