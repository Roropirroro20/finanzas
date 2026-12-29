import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, Moon, Plus, Search, Sun } from 'lucide-react';
import { formatMonthShort, isSameMonth } from '../../lib/dates';
import { PILL_LAYOUT, TAP_PRIMARY, primaryInteractiveProps } from '../../lib/motion';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import type { SyncStatus } from '../../types/finance';

interface TopBarProps {
  month: Date;
  monthDirection?: 1 | -1;
  scrolled: boolean;
  syncStatus: SyncStatus;
  showNewButton: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenMonthPicker: () => void;
  onGoToday: () => void;
  onNewMovement: () => void;
  onOpenCommandPalette: () => void;
}

export function TopBar({
  month,
  monthDirection = 1,
  scrolled,
  syncStatus,
  showNewButton,
  onPrevMonth,
  onNextMonth,
  onOpenMonthPicker,
  onGoToday,
  onNewMovement,
  onOpenCommandPalette,
}: TopBarProps) {
  const { resolvedTheme, toggleDarkMode, privacyMode, togglePrivacyMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const isCurrent = isSameMonth(month, new Date());
  const monthLabel = formatMonthShort(month);
  const syncLabel =
    syncStatus === 'syncing'
      ? 'Guardando...'
      : syncStatus === 'offline'
        ? 'Sin conexión'
        : 'Sincronizado';

  return (
    <header className={`topbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="topbar-inner">
        <div className="month-nav" data-tour="month-nav">
          <motion.button
            type="button"
            className="icon-btn"
            aria-label="Mes anterior"
            onClick={onPrevMonth}
            whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
          >
            <ChevronLeft size={16} strokeWidth={2} />
          </motion.button>
          <motion.button
            type="button"
            className="month-pill"
            onClick={onOpenMonthPicker}
            title="Elegir mes"
            whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
          >
            <span className="month-pill-viewport">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={monthLabel}
                  initial={prefersReducedMotion ? false : { opacity: 0, x: monthDirection * 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: monthDirection * -10 }}
                  transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                  style={{ display: 'inline-block' }}
                >
                  {monthLabel}
                </motion.span>
              </AnimatePresence>
            </span>
            <ChevronDown size={14} strokeWidth={2} style={{ opacity: 0.6 }} />
          </motion.button>
          <motion.button
            type="button"
            className="icon-btn"
            aria-label="Mes siguiente"
            onClick={onNextMonth}
            whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
          >
            <ChevronRight size={16} strokeWidth={2} />
          </motion.button>
          <AnimatePresence initial={false}>
            {!isCurrent && (
              <motion.button
                key="today-pill"
                type="button"
                className="today-btn"
                onClick={onGoToday}
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
              >
                Hoy
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="cmdk-trigger"
            data-tour="cmdk-trigger"
            onClick={onOpenCommandPalette}
            aria-label="Abrir paleta de comandos (Ctrl+K)"
            title="Paleta de comandos (Ctrl+K / ⌘K)"
          >
            <Search size={14} strokeWidth={2} />
            <span className="cmdk-lbl">Buscar...</span>
            <span className="cmdk-short">Ctrl K</span>
          </button>

          <motion.button
            type="button"
            className={`icon-btn ${privacyMode ? 'active' : ''}`}
            data-tour="privacy-toggle"
            onClick={togglePrivacyMode}
            aria-label={privacyMode ? 'Mostrar montos' : 'Ocultar montos (modo privacidad)'}
            aria-pressed={privacyMode}
            title={privacyMode ? 'Mostrar montos' : 'Ocultar montos'}
            whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
          >
            {privacyMode ? <EyeOff size={15} strokeWidth={2} /> : <Eye size={15} strokeWidth={2} />}
          </motion.button>

          <motion.button
            type="button"
            className="icon-btn theme-quick-btn"
            data-tour="theme-toggle"
            onClick={toggleDarkMode}
            aria-label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={resolvedTheme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
          >
            {resolvedTheme === 'dark' ? <Sun size={15} strokeWidth={2} /> : <Moon size={15} strokeWidth={2} />}
          </motion.button>

          <div className="sync-pill" aria-live="polite" title={syncLabel}>
            <span className={`sync-dot ${syncStatus === 'ok' ? '' : syncStatus}`} />
            <span className="sync-text">{syncLabel}</span>
          </div>

          {showNewButton && (
            <motion.button
              type="button"
              className="new-btn-desktop"
              data-tour="new-movement-desktop"
              onClick={onNewMovement}
              {...primaryInteractiveProps(prefersReducedMotion)}
            >
              <Plus size={15} strokeWidth={2.2} />
              <span>Nuevo</span>
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
}
