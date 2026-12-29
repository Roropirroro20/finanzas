import { motion, useReducedMotion } from 'framer-motion';
import { LayoutGrid, List, Target, MoreHorizontal } from 'lucide-react';
import { PILL_LAYOUT } from '../../lib/motion';
import type { ViewId } from '../../types/finance';

interface MobileTabBarProps {
  activeView: ViewId;
  onSelect: (view: ViewId) => void;
  onOpenMore: () => void;
}

const MORE_VIEWS: ViewId[] = ['cuentas', 'analisis', 'ajustes'];

export function MobileTabBar({ activeView, onSelect, onOpenMore }: MobileTabBarProps) {
  const prefersReducedMotion = useReducedMotion();
  const isMore = MORE_VIEWS.includes(activeView);
  const tabs: Array<{ key: string; label: string; icon: typeof LayoutGrid; active: boolean; action: () => void }> = [
    { key: 'inicio', label: 'Inicio', icon: LayoutGrid, active: activeView === 'inicio', action: () => onSelect('inicio') },
    { key: 'movimientos', label: 'Movim.', icon: List, active: activeView === 'movimientos', action: () => onSelect('movimientos') },
    { key: 'metas', label: 'Metas', icon: Target, active: activeView === 'metas', action: () => onSelect('metas') },
    { key: 'more', label: 'Más', icon: MoreHorizontal, active: isMore, action: onOpenMore },
  ];

  return (
    <nav className="tabbar" data-tour="nav-mobile" aria-label="Navegación móvil">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.key}
            type="button"
            className={`tab ${tab.active ? 'active' : ''}`}
            onClick={tab.action}
          >
            {tab.active && (
              <motion.span
                layoutId="tab-active-line"
                className="tab-active-line"
                transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
              />
            )}
            <Icon size={18} strokeWidth={1.85} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
