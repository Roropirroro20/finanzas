import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  LayoutGrid,
  List,
  Target,
  Repeat2,
  LineChart,
  Search,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { PILL_LAYOUT, TAP_PRIMARY } from '../../lib/motion';
import type { ViewId } from '../../types/finance';

export const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof LayoutGrid }> = [
  { id: 'inicio', label: 'Inicio', icon: LayoutGrid },
  { id: 'movimientos', label: 'Movimientos', icon: List },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'cuentas', label: 'Fijos y deudas', icon: Repeat2 },
  { id: 'analisis', label: 'Análisis', icon: LineChart },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

interface SidebarProps {
  activeView: ViewId;
  onSelect: (view: ViewId) => void;
  onOpenCommandPalette: () => void;
  user: User;
  compact?: boolean;
  onToggleCompact?: () => void;
}

export function Sidebar({
  activeView,
  onSelect,
  onOpenCommandPalette,
  user,
  compact = false,
  onToggleCompact,
}: SidebarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [hoveredExpand, setHoveredExpand] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const name = user.displayName || 'Usuario';
  const email = user.email || '';
  const initial = name.charAt(0).toUpperCase();
  const isCollapsedVisual = compact && !hoveredExpand;

  return (
    <motion.aside
      className={`sidebar ${compact ? 'is-compact' : ''} ${hoveredExpand && compact ? 'is-peeking' : ''}`}
      aria-label="Navegación principal"
      initial={false}
      animate={{ width: isCollapsedVisual ? 72 : 236 }}
      transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
      onPointerEnter={(e) => {
        if (compact && e.pointerType === 'mouse') setHoveredExpand(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHoveredExpand(false);
      }}
    >
      <div className="sb-brand">
        <img src="/icon.png" alt="Mis Finanzas" />
        <span className="sb-brand-txt">Mis Finanzas</span>
        {onToggleCompact && (
          <motion.button
            type="button"
            className="sb-collapse-btn"
            aria-label={compact ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            title={compact ? 'Expandir menú' : 'Contraer menú'}
            onClick={() => {
              setHoveredExpand(false);
              onToggleCompact();
            }}
            whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
          >
            {compact ? <PanelLeftOpen size={14} strokeWidth={1.9} /> : <PanelLeftClose size={14} strokeWidth={1.9} />}
          </motion.button>
        )}
      </div>

      <div className="sb-section-lbl">Workspace</div>

      <nav className="sb-nav" data-tour="nav-desktop">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              className={`sb-item ${active ? 'active' : ''}`}
              title={isCollapsedVisual ? item.label : undefined}
              aria-label={item.label}
              onClick={() => onSelect(item.id)}
              whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
            >
              {active && (
                <motion.span
                  layoutId="sb-active-bg"
                  className="sb-active-bg"
                  transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                />
              )}
              <Icon size={17} strokeWidth={1.85} />
              <span className="sb-item-lbl">{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      <motion.button
        type="button"
        className="sb-cmdk"
        title={isCollapsedVisual ? 'Comandos (Ctrl+K)' : undefined}
        aria-label="Abrir comandos"
        onClick={onOpenCommandPalette}
        whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
      >
        <Search size={14} strokeWidth={2} />
        <span className="sb-cmdk-lbl">Comandos...</span>
        <kbd>⌘K</kbd>
      </motion.button>

      <motion.button
        type="button"
        className="sb-user"
        title={isCollapsedVisual ? name : undefined}
        onClick={() => onSelect('ajustes')}
        whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
      >
        <div className="avatar">
          {user.photoURL && !imgFailed ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
            />
          ) : (
            initial
          )}
        </div>
        <div className="sb-user-meta" style={{ minWidth: 0, flex: 1 }}>
          <div className="un">{name}</div>
          <div className="ue">{email}</div>
        </div>
      </motion.button>
    </motion.aside>
  );
}
