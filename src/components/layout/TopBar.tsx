import { ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { formatMonthShort, isSameMonth } from '../../lib/dates';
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
}: TopBarProps) {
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
        <div className="month-nav">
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
          <div className="sync-pill" aria-live="polite" title={syncLabel}>
            <span className={`sync-dot ${syncStatus === 'ok' ? '' : syncStatus}`} />
            <span className="sync-text">{syncLabel}</span>
          </div>
          {showNewButton && (
            <button type="button" className="new-btn-desktop" onClick={onNewMovement}>
              <Plus size={15} strokeWidth={2.2} />
              <span>Nuevo</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
