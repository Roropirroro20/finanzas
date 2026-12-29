import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Handshake,
  LayoutGrid,
  LineChart,
  List,
  Monitor,
  Moon,
  Plus,
  Repeat2,
  Search,
  Settings,
  Sun,
  Target,
} from 'lucide-react';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { DRAWER_BACKDROP, DRAWER_OVERLAY } from '../../lib/motion';
import type { ViewId } from '../../types/finance';

interface CommandAction {
  id: string;
  group: 'Acciones rápidas' | 'Navegación' | 'Periodo' | 'Preferencias';
  title: string;
  subtitle?: string;
  keywords: string;
  icon: typeof LayoutGrid;
  shortcut?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
  onNewMovement: () => void;
  onOpenCardPay: () => void;
  onNewFixed: () => void;
  onNewDebt: () => void;
  onNewCatGoal: () => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToday: () => void;
  onOpenMonthPicker: () => void;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onOpenGuide: () => void;
  onStartTour: () => void;
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onNewMovement,
  onOpenCardPay,
  onNewFixed,
  onNewDebt,
  onNewCatGoal,
  onPrevMonth,
  onNextMonth,
  onGoToday,
  onOpenMonthPicker,
  onExportPdf,
  onExportCsv,
  onOpenGuide,
  onStartTour,
}: CommandPaletteProps) {
  const { theme, resolvedTheme, setTheme, toggleDarkMode, privacyMode, togglePrivacyMode } =
    useAppPreferences();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const actions = useMemo<CommandAction[]>(
    () => [
      {
        id: 'act-new-mov',
        group: 'Acciones rápidas',
        title: 'Nuevo movimiento',
        subtitle: 'Registrar ingreso, egreso o compra en cuotas',
        keywords: 'nuevo movimiento gasto ingreso egreso cuotas agregar',
        icon: Plus,
        shortcut: 'N',
        run: onNewMovement,
      },
      {
        id: 'act-card-pay',
        group: 'Acciones rápidas',
        title: 'Registrar pago de tarjeta',
        subtitle: 'Saldar T. Crédito sin duplicar egresos',
        keywords: 'pagar tarjeta credito tc abono',
        icon: CreditCard,
        run: onOpenCardPay,
      },
      {
        id: 'act-new-fixed',
        group: 'Acciones rápidas',
        title: 'Nuevo gasto fijo',
        subtitle: 'Agregar suscripción, servicio o cuota',
        keywords: 'nuevo fijo suscripcion alquiler cuota recurrente',
        icon: Repeat2,
        run: onNewFixed,
      },
      {
        id: 'act-new-debt',
        group: 'Acciones rápidas',
        title: 'Nueva deuda o préstamo',
        subtitle: 'Controlar lo que debes o te deben',
        keywords: 'deuda prestamo debo deben nuevo',
        icon: Handshake,
        run: onNewDebt,
      },
      {
        id: 'act-new-goal',
        group: 'Acciones rápidas',
        title: 'Nueva meta de gasto',
        subtitle: 'Fijar límite mensual por categoría',
        keywords: 'meta limite presupuesto categoria',
        icon: Target,
        run: onNewCatGoal,
      },
      {
        id: 'act-pdf',
        group: 'Acciones rápidas',
        title: 'Exportar reporte mensual en PDF',
        subtitle: 'Abrir vista editorial lista para imprimir o guardar',
        keywords: 'exportar pdf imprimir reporte resumen mensual',
        icon: FileText,
        run: onExportPdf,
      },
      {
        id: 'act-tour',
        group: 'Acciones rápidas',
        title: 'Repetir tour guiado',
        subtitle: 'Iniciar recorrido interactivo de 6 pasos',
        keywords: 'repetir tour guiado tutorial onboarding recorrido bienvenida',
        icon: Compass,
        run: onStartTour,
      },
      {
        id: 'act-csv',
        group: 'Acciones rápidas',
        title: 'Exportar movimientos a CSV',
        subtitle: 'Descargar archivo compatible con Excel o Sheets',
        keywords: 'exportar csv excel descargar respaldo',
        icon: Download,
        run: onExportCsv,
      },
      {
        id: 'nav-inicio',
        group: 'Navegación',
        title: 'Ir a Inicio',
        subtitle: 'Balance mensual, salud y vencimientos',
        keywords: 'inicio dashboard resumen home balance',
        icon: LayoutGrid,
        run: () => onNavigate('inicio'),
      },
      {
        id: 'nav-mov',
        group: 'Navegación',
        title: 'Ir a Movimientos',
        subtitle: 'Historial, buscador y filtros del mes',
        keywords: 'movimientos transacciones historial gastos ingresos',
        icon: List,
        run: () => onNavigate('movimientos'),
      },
      {
        id: 'nav-metas',
        group: 'Navegación',
        title: 'Ir a Metas',
        subtitle: 'Límites por categoría y metas de ahorro',
        keywords: 'metas ahorro presupuesto ritmo pacing',
        icon: Target,
        run: () => onNavigate('metas'),
      },
      {
        id: 'nav-cuentas',
        group: 'Navegación',
        title: 'Ir a Fijos y deudas',
        subtitle: 'Pagos recurrentes, cuotas y préstamos',
        keywords: 'fijos deudas cuentas vencimientos cuotas',
        icon: Repeat2,
        run: () => onNavigate('cuentas'),
      },
      {
        id: 'nav-analisis',
        group: 'Navegación',
        title: 'Ir a Análisis',
        subtitle: 'Proyecciones, acumulado y recomendaciones',
        keywords: 'analisis proyecciones grafico acumulado consejos',
        icon: LineChart,
        run: () => onNavigate('analisis'),
      },
      {
        id: 'nav-ajustes',
        group: 'Navegación',
        title: 'Ir a Ajustes',
        subtitle: 'Tema, privacidad, sueldo, tipo de cambio y datos',
        keywords: 'ajustes configuracion settings tema privacidad sueldo dolar',
        icon: Settings,
        run: () => onNavigate('ajustes'),
      },
      {
        id: 'nav-guide',
        group: 'Navegación',
        title: 'Guía de uso / Ayuda',
        subtitle: 'Video introductorio, instructivo y atajos en Ajustes',
        keywords: 'guia uso ayuda tutorial instructivo video manual faq',
        icon: BookOpen,
        run: onOpenGuide,
      },
      {
        id: 'per-prev',
        group: 'Periodo',
        title: 'Mes anterior',
        keywords: 'mes anterior atras pasado periodo',
        icon: ChevronLeft,
        run: onPrevMonth,
      },
      {
        id: 'per-next',
        group: 'Periodo',
        title: 'Mes siguiente',
        keywords: 'mes siguiente proximo futuro periodo',
        icon: ChevronRight,
        run: onNextMonth,
      },
      {
        id: 'per-today',
        group: 'Periodo',
        title: 'Ir al mes actual',
        keywords: 'hoy mes actual presente',
        icon: Calendar,
        run: onGoToday,
      },
      {
        id: 'per-picker',
        group: 'Periodo',
        title: 'Elegir mes específico...',
        keywords: 'selector calendario elegir mes año',
        icon: Calendar,
        run: onOpenMonthPicker,
      },
      {
        id: 'pref-privacy',
        group: 'Preferencias',
        title: privacyMode ? 'Desactivar modo privacidad' : 'Activar modo privacidad',
        subtitle: privacyMode ? 'Mostrar montos en toda la app' : 'Ocultar montos (S/ ••••) en toda la app',
        keywords: 'privacidad ocultar mostrar montos ojo',
        icon: privacyMode ? Eye : EyeOff,
        run: togglePrivacyMode,
      },
      {
        id: 'pref-toggle-theme',
        group: 'Preferencias',
        title: resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
        keywords: 'tema oscuro claro dark light modo alternar',
        icon: resolvedTheme === 'dark' ? Sun : Moon,
        run: toggleDarkMode,
      },
      {
        id: 'pref-theme-light',
        group: 'Preferencias',
        title: 'Tema: Claro',
        subtitle: theme === 'light' ? 'Activo actualmente' : 'Usar apariencia editorial clara',
        keywords: 'tema claro light',
        icon: Sun,
        run: () => setTheme('light'),
      },
      {
        id: 'pref-theme-dark',
        group: 'Preferencias',
        title: 'Tema: Oscuro',
        subtitle: theme === 'dark' ? 'Activo actualmente' : 'Usar apariencia editorial oscura',
        keywords: 'tema oscuro dark',
        icon: Moon,
        run: () => setTheme('dark'),
      },
      {
        id: 'pref-theme-system',
        group: 'Preferencias',
        title: 'Tema: Sistema',
        subtitle: theme === 'system' ? 'Activo actualmente' : 'Seguir preferencia del dispositivo',
        keywords: 'tema sistema automatico dispositivo',
        icon: Monitor,
        run: () => setTheme('system'),
      },
    ],
    [
      onNewMovement,
      onOpenCardPay,
      onNewFixed,
      onNewDebt,
      onNewCatGoal,
      onExportPdf,
      onStartTour,
      onExportCsv,
      onNavigate,
      onOpenGuide,
      onPrevMonth,
      onNextMonth,
      onGoToday,
      onOpenMonthPicker,
      privacyMode,
      togglePrivacyMode,
      resolvedTheme,
      toggleDarkMode,
      theme,
      setTheme,
    ]
  );

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return actions;
    return actions.filter((a) =>
      normalize(`${a.title} ${a.subtitle ?? ''} ${a.group} ${a.keywords}`).includes(q)
    );
  }, [actions, query]);

  const grouped = useMemo(() => {
    const order: CommandAction['group'][] = [
      'Acciones rápidas',
      'Navegación',
      'Periodo',
      'Preferencias',
    ];
    return order
      .map((g) => ({ group: g, items: filtered.filter((it) => it.group === g) }))
      .filter((sec) => sec.items.length > 0);
  }, [filtered]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, onClose]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-cmd-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const execute = (action: CommandAction) => {
    onClose();
    action.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
      return;
    }
    if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      execute(filtered[activeIndex]);
    }
  };

  let flatCursor = 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cmdk-backdrop"
          initial={DRAWER_BACKDROP.initial}
          animate={DRAWER_BACKDROP.animate}
          exit={DRAWER_BACKDROP.exit}
          transition={DRAWER_BACKDROP.transition}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Paleta de comandos"
            className="cmdk-dialog"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: DRAWER_OVERLAY.transition }}
            exit={{ opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.14 } }}
            onKeyDown={handleKeyDown}
          >
            <div className="cmdk-input-wrap">
              <Search size={17} strokeWidth={2} />
              <input
                ref={inputRef}
                type="text"
                placeholder="Buscar comando, vista o acción..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Buscar comando"
              />
              <span className="cmdk-kbd">Esc</span>
            </div>

            <div className="cmdk-list" ref={listRef}>
              {filtered.length === 0 ? (
                <div className="cmdk-empty">No se encontraron acciones para «{query}».</div>
              ) : (
                grouped.map((sec) => (
                  <div key={sec.group}>
                    <div className="cmdk-group-lbl">{sec.group}</div>
                    {sec.items.map((item) => {
                      const idx = flatCursor++;
                      const Icon = item.icon;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-cmd-idx={idx}
                          className={`cmdk-item ${isActive ? 'active' : ''}`}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => execute(item)}
                        >
                          <span className="cmdk-item-ic">
                            <Icon size={15} strokeWidth={1.9} />
                          </span>
                          <span className="cmdk-item-main">
                            <span className="cmdk-item-title">{item.title}</span>
                            {item.subtitle && <span className="cmdk-item-sub">{item.subtitle}</span>}
                          </span>
                          {item.shortcut && <span className="cmdk-kbd">{item.shortcut}</span>}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="cmdk-footer">
              <div className="cmdk-footer-hints">
                <span><kbd className="cmdk-kbd">↑↓</kbd> navegar</span>
                <span><kbd className="cmdk-kbd">↵</kbd> ejecutar</span>
                <span><kbd className="cmdk-kbd">Esc</kbd> cerrar</span>
              </div>
              <span>Mis Finanzas</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
