import { ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, Moon, Plus, Search, Sun } from 'lucide-react';
import { formatMonthShort, isSameMonth } from '../../lib/dates';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import type { SyncStatus } from '../../types/finance';

interface TopBarProps {
  month: Date;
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
  const isCurrent = isSameMonth(month, new Date());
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
          <button
            type="button"
            className="icon-btn"
            aria-label="Mes anterior"
            onClick={onPrevMonth}
          >
            <ChevronLeft size={16} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="month-pill"
            onClick={onOpenMonthPicker}
            title="Elegir mes"
          >
            <span>{formatMonthShort(month)}</span>
            <ChevronDown size={14} strokeWidth={2} style={{ opacity: 0.6 }} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Mes siguiente"
            onClick={onNextMonth}
          >
            <ChevronRight size={16} strokeWidth={2} />
          </button>
          {!isCurrent && (
            <button type="button" className="today-btn" onClick={onGoToday}>
              Hoy
            </button>
          )}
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

          <button
            type="button"
            className={`icon-btn ${privacyMode ? 'active' : ''}`}
            data-tour="privacy-toggle"
            onClick={togglePrivacyMode}
            aria-label={privacyMode ? 'Mostrar montos' : 'Ocultar montos (modo privacidad)'}
            aria-pressed={privacyMode}
            title={privacyMode ? 'Mostrar montos' : 'Ocultar montos'}
          >
            {privacyMode ? <EyeOff size={15} strokeWidth={2} /> : <Eye size={15} strokeWidth={2} />}
          </button>

          <button
            type="button"
            className="icon-btn theme-quick-btn"
            data-tour="theme-toggle"
            onClick={toggleDarkMode}
            aria-label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={resolvedTheme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          >
            {resolvedTheme === 'dark' ? <Sun size={15} strokeWidth={2} /> : <Moon size={15} strokeWidth={2} />}
          </button>

          <div className="sync-pill" aria-live="polite" title={syncLabel}>
            <span className={`sync-dot ${syncStatus === 'ok' ? '' : syncStatus}`} />
            <span className="sync-text">{syncLabel}</span>
          </div>

          {showNewButton && (
            <button
              type="button"
              className="new-btn-desktop"
              data-tour="new-movement-desktop"
              onClick={onNewMovement}
            >
              <Plus size={15} strokeWidth={2.2} />
              <span>Nuevo</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
