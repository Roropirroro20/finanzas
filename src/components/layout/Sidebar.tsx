import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  List,
  Target,
  Repeat2,
  LineChart,
  Search,
  Settings,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { SPRING_SNAPPY } from '../../lib/motion';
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
}

export function Sidebar({ activeView, onSelect, onOpenCommandPalette, user }: SidebarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const name = user.displayName || 'Usuario';
  const email = user.email || '';
  const initial = name.charAt(0).toUpperCase();

  return (
    <aside className="sidebar" aria-label="Navegación principal">
      <div className="sb-brand">
        <img src="/icon.png" alt="Mis Finanzas" />
        <span>Mis Finanzas</span>
      </div>
      <div className="sb-section-lbl">Workspace</div>
      <nav className="sb-nav" data-tour="nav-desktop">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sb-item ${active ? 'active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              {active && (
                <motion.span
                  layoutId="sb-active-bg"
                  className="sb-active-bg"
                  transition={SPRING_SNAPPY}
                />
              )}
              <Icon size={17} strokeWidth={1.85} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <button type="button" className="sb-cmdk" onClick={onOpenCommandPalette}>
        <Search size={14} strokeWidth={2} />
        <span>Comandos...</span>
        <kbd>⌘K</kbd>
      </button>
      <button type="button" className="sb-user" onClick={() => onSelect('ajustes')}>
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
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="un">{name}</div>
          <div className="ue">{email}</div>
        </div>
      </button>
    </aside>
  );
}
