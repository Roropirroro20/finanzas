import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { DRAWER_BACKDROP, DRAWER_OVERLAY, DRAWER_SIDE_RIGHT } from '../../lib/motion';

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  narrow?: boolean;
  variant?: 'sheet' | 'drawer';
  children: ReactNode;
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  narrow = false,
  variant = 'sheet',
  children,
}: ModalSheetProps) {
  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isDrawer = variant === 'drawer';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const panelMotion = isDrawer ? DRAWER_SIDE_RIGHT : DRAWER_OVERLAY;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`modal-bg ${isDrawer ? 'is-drawer' : ''}`}
          initial={prefersReducedMotion ? { opacity: 1 } : DRAWER_BACKDROP.initial}
          animate={DRAWER_BACKDROP.animate}
          exit={prefersReducedMotion ? { opacity: 0 } : DRAWER_BACKDROP.exit}
          transition={prefersReducedMotion ? { duration: 0 } : DRAWER_BACKDROP.transition}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`modal-sheet ${narrow ? 'narrow' : ''} ${isDrawer ? 'drawer-right' : ''}`}
            initial={prefersReducedMotion ? false : panelMotion.initial}
            animate={panelMotion.animate}
            exit={prefersReducedMotion ? { opacity: 0 } : panelMotion.exit}
            transition={prefersReducedMotion ? { duration: 0 } : panelMotion.transition}
            onTouchStart={
              isDrawer
                ? (e) => {
                    startXRef.current = e.touches[0].clientX;
                  }
                : undefined
            }
            onTouchMove={
              isDrawer
                ? (e) => {
                    if (startXRef.current === null) return;
                    if (e.touches[0].clientX - startXRef.current > 64) {
                      startXRef.current = null;
                      onClose();
                    }
                  }
                : undefined
            }
            onTouchEnd={
              isDrawer
                ? () => {
                    startXRef.current = null;
                  }
                : undefined
            }
          >
            <button
              type="button"
              className="modal-x"
              aria-label="Cerrar"
              onClick={onClose}
            >
              <X size={16} strokeWidth={2} />
            </button>
            {!isDrawer && (
              <div
                className="modal-handle"
                onTouchStart={(e) => {
                  startYRef.current = e.touches[0].clientY;
                }}
                onTouchMove={(e) => {
                  if (startYRef.current === null) return;
                  if (e.touches[0].clientY - startYRef.current > 60) {
                    startYRef.current = null;
                    onClose();
                  }
                }}
                onTouchEnd={() => {
                  startYRef.current = null;
                }}
              />
            )}
            <div className="modal-title">{title}</div>
            {subtitle && <div className="modal-sub">{subtitle}</div>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
