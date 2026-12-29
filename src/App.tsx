import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { LineChart, Plus, Repeat2, Settings } from 'lucide-react';
import { useFinanceStore } from './hooks/useFinanceStore';
import { useMonthNav } from './hooks/useMonthNav';
import { getCardCreditTotals, getFxRate, getMonthTx } from './lib/calculations';
import { monthKey } from './lib/dates';
import { exportTransactionsCSV } from './lib/format';
import { getHasSeenTour, setHasSeenTour } from './lib/storage';
import { EASE_OUT_EXPO, primaryInteractiveProps } from './lib/motion';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { MobileTabBar } from './components/layout/MobileTabBar';
import { Toast } from './components/layout/Toast';
import { DashboardSkeleton } from './components/ui/DashboardSkeleton';
import { ErrorBanner } from './components/ui/ErrorBanner';
import { ModalSheet } from './components/ui/ModalSheet';
import { OnboardingTour } from './components/onboarding/OnboardingTour';
import { CommandPalette } from './components/modals/CommandPalette';
import { MovementModal } from './components/modals/MovementModal';
import { CardPaymentModal } from './components/modals/CardPaymentModal';
import { FixedModal } from './components/modals/FixedModal';
import { DebtModal } from './components/modals/DebtModal';
import { GoalModal } from './components/modals/GoalModal';
import { CatGoalModal } from './components/modals/CatGoalModal';
import { MonthPickerModal } from './components/modals/MonthPickerModal';
import { MonthlyPdfReport } from './components/print/MonthlyPdfReport';
import { AuthView } from './views/AuthView';
import { InicioView } from './views/InicioView';
import { MovimientosView } from './views/MovimientosView';
import { MetasView } from './views/MetasView';
import { CuentasView } from './views/CuentasView';
import { AnalisisView } from './views/AnalisisView';
import { AjustesView } from './views/AjustesView';
import type {
  Debt,
  FixedExpense,
  MonthlyGoal,
  SpecificGoal,
  ToastItem,
  Transaction,
  ViewId,
} from './types/finance';

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [activeView, setActiveView] = useState<ViewId>('inicio');
  const [sidebarCompact, setSidebarCompact] = useState(false);
  const [pendingCatFilter, setPendingCatFilter] = useState<string | undefined>(undefined);
  const [scrolled, setScrolled] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'default') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToast({ id, message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2300);
  }, []);

  const store = useFinanceStore(notify);
  const monthNav = useMonthNav();

  // Tour & Modal states
  const [tourOpen, setTourOpen] = useState(false);
  const [tourRunKey, setTourRunKey] = useState(0);
  const autoTourCheckedUidRef = useRef<string | null>(null);

  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [movModal, setMovModal] = useState<{ open: boolean; editing: Transaction | null }>({ open: false, editing: null });
  const [cardPayModal, setCardPayModal] = useState<{ open: boolean; editing: Transaction | null }>({ open: false, editing: null });
  const [fixedModal, setFixedModal] = useState<{ open: boolean; editing: FixedExpense | null }>({ open: false, editing: null });
  const [debtModal, setDebtModal] = useState<{ open: boolean; editing: Debt | null }>({ open: false, editing: null });
  const [goalModal, setGoalModal] = useState<{ open: boolean; editing: SpecificGoal | null }>({ open: false, editing: null });
  const [catGoalModal, setCatGoalModal] = useState<{ open: boolean; editing: MonthlyGoal | null }>({ open: false, editing: null });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!store.user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (tourOpen) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdkOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store.user, tourOpen]);

  // Auto-start guided tour once per signed-in user
  useEffect(() => {
    if (!store.authReady || store.loadingData || !store.user) return;
    const uid = store.user.uid;
    if (autoTourCheckedUidRef.current === uid) return;
    autoTourCheckedUidRef.current = uid;
    if (getHasSeenTour(uid)) return;

    const timer = window.setTimeout(() => {
      setTourRunKey((k) => k + 1);
      setTourOpen(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [store.authReady, store.loadingData, store.user]);

  const navigate = useCallback((view: ViewId, categoryFilter?: string) => {
    setActiveView(view);
    if (view === 'movimientos' && categoryFilter) {
      setPendingCatFilter(categoryFilter);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleEditTx = useCallback((tx: Transaction) => {
    if (tx.isCardPayment) setCardPayModal({ open: true, editing: tx });
    else setMovModal({ open: true, editing: tx });
  }, []);

  const handleDeleteTx = useCallback(
    (tx: Transaction) => {
      const label = tx.isCardPayment
        ? tx.description || 'Pago de tarjeta de crédito'
        : tx.description || 'este movimiento';
      if (!window.confirm(`¿Eliminar "${label}"?`)) return;
      void store.deleteMovement(tx.id);
    },
    [store]
  );

  const handleExportPdf = useCallback(() => {
    notify('Preparando vista PDF del mes...', 'default');
    window.setTimeout(() => {
      window.print();
    }, 80);
  }, [notify]);

  const handleExportCsv = useCallback(() => {
    const ok = exportTransactionsCSV(store.state.transactions);
    notify(ok ? 'CSV descargado' : 'No hay movimientos para exportar', ok ? 'ok' : 'warn');
  }, [store.state.transactions, notify]);

  const handleStartTour = useCallback(() => {
    setCmdkOpen(false);
    setMoreOpen(false);
    setActiveView('inicio');
    window.scrollTo({ top: 0, behavior: 'auto' });
    setTourRunKey((k) => k + 1);
    setTourOpen(true);
  }, []);

  const handleCompleteTour = useCallback(() => {
    if (store.user?.uid) {
      setHasSeenTour(store.user.uid, true);
    }
    setTourOpen(false);
    setActiveView('inicio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [store.user?.uid]);

  const handleSkipTour = useCallback(() => {
    if (store.user?.uid) {
      setHasSeenTour(store.user.uid, true);
    }
    setTourOpen(false);
  }, [store.user?.uid]);

  const handleOpenGuide = useCallback(() => {
    setActiveView('ajustes');
    const tryScroll = (attempt = 0) => {
      const el = document.getElementById('guia-de-uso');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (attempt < 8) {
        window.setTimeout(() => tryScroll(attempt + 1), 90);
      }
    };
    window.setTimeout(() => tryScroll(0), 220);
  }, []);

  const monthTx = useMemo(
    () => getMonthTx(store.state.transactions, monthNav.month),
    [store.state.transactions, monthNav.month]
  );
  const cardTotals = useMemo(() => getCardCreditTotals(monthTx), [monthTx]);
  const fx = getFxRate(store.state);
  const activeMonthKey = monthKey(monthNav.month);

  if (!store.authReady) {
    return (
      <div className="splash" aria-label="Cargando">
        <img src="/icon.png" alt="Mis Finanzas" className="splash-logo" />
        <div className="splash-spin" />
      </div>
    );
  }

  if (!store.user) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthView />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`shell ${sidebarCompact ? 'sidebar-compact' : ''}`}>
        <Sidebar
          activeView={activeView}
          onSelect={(v) => navigate(v)}
          onOpenCommandPalette={() => setCmdkOpen(true)}
          user={store.user}
          compact={sidebarCompact}
          onToggleCompact={() => setSidebarCompact((c) => !c)}
        />

        <div className="main">
          <TopBar
            month={monthNav.month}
            monthDirection={monthNav.direction}
            scrolled={scrolled}
            syncStatus={store.syncStatus}
            showNewButton={activeView !== 'ajustes'}
            onPrevMonth={monthNav.prevMonth}
            onNextMonth={monthNav.nextMonth}
            onOpenMonthPicker={() => setMonthPickerOpen(true)}
            onGoToday={monthNav.goToday}
            onNewMovement={() => setMovModal({ open: true, editing: null })}
            onOpenCommandPalette={() => setCmdkOpen(true)}
          />

          <main className="container">
            {store.error && (
              <ErrorBanner message={store.error} onRetry={store.retrySync} />
            )}

            {store.loadingData ? (
              <DashboardSkeleton activeView={activeView} />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeView}-${activeMonthKey}`}
                  initial={{ opacity: 0, x: monthNav.direction * 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: monthNav.direction * -14 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                >
                  {activeView === 'inicio' && (
                    <InicioView
                      state={store.state}
                      monthDate={monthNav.month}
                      busy={store.busy}
                      onNavigate={navigate}
                      onOpenNewMov={() => setMovModal({ open: true, editing: null })}
                      onEditTx={handleEditTx}
                      onDeleteTx={handleDeleteTx}
                      onOpenCardPay={() => setCardPayModal({ open: true, editing: null })}
                      onOpenNewFixed={() => setFixedModal({ open: true, editing: null })}
                      onPayFixed={(id) => void store.markFixedPaid(id, monthNav.month)}
                      onPayDebt={(id) => void store.toggleDebt(id, true, monthNav.month)}
                    />
                  )}

                  {activeView === 'movimientos' && (
                    <MovimientosView
                      transactions={store.state.transactions}
                      monthDate={monthNav.month}
                      initialCategory={pendingCatFilter}
                      onConsumeInitialCategory={() => setPendingCatFilter(undefined)}
                      onOpenNewMov={() => setMovModal({ open: true, editing: null })}
                      onEditTx={handleEditTx}
                      onDeleteTx={handleDeleteTx}
                    />
                  )}

                  {activeView === 'metas' && (
                    <MetasView
                      state={store.state}
                      monthDate={monthNav.month}
                      busy={store.busy}
                      onNavigate={(v) => navigate(v)}
                      onNewCatGoal={() => setCatGoalModal({ open: true, editing: null })}
                      onEditCatGoal={(g) => setCatGoalModal({ open: true, editing: g })}
                      onDeleteCatGoal={(id) => {
                        if (window.confirm('¿Eliminar esta meta de gasto?')) void store.deleteCatGoal(id);
                      }}
                      onCopyPrevGoals={(targetKey) => void store.copyPrevMonthCatGoals(targetKey)}
                      onNewSpecificGoal={() => setGoalModal({ open: true, editing: null })}
                      onEditSpecificGoal={(g) => setGoalModal({ open: true, editing: g })}
                      onAdjustSpecificGoal={(id, delta) => void store.adjustSpecificGoal(id, delta)}
                      onDeleteSpecificGoal={(id) => {
                        if (window.confirm('¿Eliminar esta meta de ahorro?')) void store.deleteSpecificGoal(id);
                      }}
                    />
                  )}

                  {activeView === 'cuentas' && (
                    <CuentasView
                      state={store.state}
                      monthDate={monthNav.month}
                      busy={store.busy}
                      onNewFixed={() => setFixedModal({ open: true, editing: null })}
                      onEditFixed={(f) => setFixedModal({ open: true, editing: f })}
                      onDeleteFixed={(id) => {
                        if (window.confirm('¿Eliminar este gasto fijo? (no borra pagos ya registrados)')) {
                          void store.deleteFixed(id);
                        }
                      }}
                      onMarkFixedPaid={(id) => void store.markFixedPaid(id, monthNav.month)}
                      onNewDebt={() => setDebtModal({ open: true, editing: null })}
                      onEditDebt={(d) => setDebtModal({ open: true, editing: d })}
                      onDeleteDebt={(id) => {
                        if (window.confirm('¿Eliminar esta deuda y sus movimientos vinculados?')) {
                          void store.deleteDebt(id);
                        }
                      }}
                      onToggleDebt={(id, settled) => void store.toggleDebt(id, settled, monthNav.month)}
                    />
                  )}

                  {activeView === 'analisis' && (
                    <AnalisisView
                      state={store.state}
                      monthDate={monthNav.month}
                      onExportPdf={handleExportPdf}
                    />
                  )}

                  {activeView === 'ajustes' && (
                    <AjustesView
                      user={store.user}
                      state={store.state}
                      onUpdateSettings={store.updateSettings}
                      onExportPdf={handleExportPdf}
                      onStartTour={handleStartTour}
                      onResetAll={store.resetAllData}
                      onSignOut={store.signOut}
                      onNotify={notify}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>

        {/* Mobile FAB */}
        {activeView !== 'ajustes' && (
          <motion.button
            type="button"
            className="fab"
            data-tour="new-movement-mobile"
            aria-label="Nuevo movimiento"
            onClick={() => setMovModal({ open: true, editing: null })}
            {...primaryInteractiveProps(prefersReducedMotion)}
          >
            <Plus size={24} strokeWidth={2.2} />
          </motion.button>
        )}

        {/* Mobile Bottom Tab Bar */}
        <MobileTabBar
          activeView={activeView}
          onSelect={(v) => navigate(v)}
          onOpenMore={() => setMoreOpen(true)}
        />

        {/* Mobile Más Drawer */}
        <ModalSheet
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          variant="drawer"
          title="Más secciones"
          subtitle="Accesos rápidos de la app"
        >
          <div className="more-list">
            <button
              type="button"
              className="more-item"
              onClick={() => { setMoreOpen(false); navigate('cuentas'); }}
            >
              <span className="more-ic"><Repeat2 size={18} /></span>
              <span>
                <div className="more-tx">Fijos y deudas</div>
                <div className="more-ds">Pagos recurrentes y préstamos</div>
              </span>
            </button>
            <button
              type="button"
              className="more-item"
              onClick={() => { setMoreOpen(false); navigate('analisis'); }}
            >
              <span className="more-ic"><LineChart size={18} /></span>
              <span>
                <div className="more-tx">Análisis</div>
                <div className="more-ds">Proyecciones, acumulado y consejos</div>
              </span>
            </button>
            <button
              type="button"
              className="more-item"
              onClick={() => { setMoreOpen(false); navigate('ajustes'); }}
            >
              <span className="more-ic"><Settings size={18} /></span>
              <span>
                <div className="more-tx">Ajustes</div>
                <div className="more-ds">Tema, privacidad, sueldo y datos</div>
              </span>
            </button>
          </div>
        </ModalSheet>

        {/* Paleta de comandos global */}
        <CommandPalette
          open={cmdkOpen}
          onClose={() => setCmdkOpen(false)}
          onNavigate={(v) => navigate(v)}
          onNewMovement={() => setMovModal({ open: true, editing: null })}
          onOpenCardPay={() => setCardPayModal({ open: true, editing: null })}
          onNewFixed={() => setFixedModal({ open: true, editing: null })}
          onNewDebt={() => setDebtModal({ open: true, editing: null })}
          onNewCatGoal={() => setCatGoalModal({ open: true, editing: null })}
          onPrevMonth={monthNav.prevMonth}
          onNextMonth={monthNav.nextMonth}
          onGoToday={monthNav.goToday}
          onOpenMonthPicker={() => setMonthPickerOpen(true)}
          onExportPdf={handleExportPdf}
          onExportCsv={handleExportCsv}
          onOpenGuide={handleOpenGuide}
          onStartTour={handleStartTour}
        />

        {/* Modales */}
        <MovementModal
          open={movModal.open}
          editing={movModal.editing}
          monthDate={monthNav.month}
          transactions={store.state.transactions}
          fxRate={fx}
          busy={store.busy}
          onClose={() => setMovModal({ open: false, editing: null })}
          onSave={(input) => store.saveMovement(input, monthNav.month)}
          onSaveInstallment={(input) => store.saveInstallmentPurchase(input, monthNav.month)}
          onDelete={(id) => store.deleteMovement(id)}
          onNotify={notify}
        />

        <CardPaymentModal
          open={cardPayModal.open}
          editing={cardPayModal.editing}
          monthDate={monthNav.month}
          creditSpent={cardTotals.creditSpent}
          creditPaid={cardTotals.creditPaid}
          creditPending={cardTotals.creditPending}
          busy={store.busy}
          onClose={() => setCardPayModal({ open: false, editing: null })}
          onSave={(input) => store.saveCardPayment(input, monthNav.month)}
          onDelete={(id) => store.deleteMovement(id)}
          onNotify={notify}
        />

        <FixedModal
          open={fixedModal.open}
          editing={fixedModal.editing}
          fxRate={fx}
          busy={store.busy}
          onClose={() => setFixedModal({ open: false, editing: null })}
          onSave={store.saveFixed}
          onNotify={notify}
        />

        <DebtModal
          open={debtModal.open}
          editing={debtModal.editing}
          fxRate={fx}
          busy={store.busy}
          onClose={() => setDebtModal({ open: false, editing: null })}
          onSave={(input) => store.saveDebt(input, monthNav.month)}
          onNotify={notify}
        />

        <GoalModal
          open={goalModal.open}
          editing={goalModal.editing}
          fxRate={fx}
          busy={store.busy}
          onClose={() => setGoalModal({ open: false, editing: null })}
          onSave={store.saveSpecificGoal}
          onNotify={notify}
        />

        <CatGoalModal
          open={catGoalModal.open}
          editing={catGoalModal.editing}
          monthDate={monthNav.month}
          transactions={store.state.transactions}
          busy={store.busy}
          onClose={() => setCatGoalModal({ open: false, editing: null })}
          onSave={(input) => store.saveCatGoal(input, monthNav.month)}
          onNotify={notify}
        />

        <MonthPickerModal
          open={monthPickerOpen}
          month={monthNav.month}
          transactions={store.state.transactions}
          onClose={() => setMonthPickerOpen(false)}
          onSelect={monthNav.setMonth}
          onGoToday={monthNav.goToday}
        />

        <Toast toast={toast} />

        <OnboardingTour
          open={tourOpen}
          runKey={tourRunKey}
          activeView={activeView}
          onNavigate={setActiveView}
          onComplete={handleCompleteTour}
          onSkip={handleSkipTour}
        />
      </div>

      {/* Reporte editorial mensual visible únicamente al imprimir / guardar PDF */}
      <MonthlyPdfReport
        state={store.state}
        monthDate={monthNav.month}
        userName={store.user.displayName}
      />
    </MotionConfig>
  );
}
