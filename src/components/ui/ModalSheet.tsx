import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SPRING_MODAL } from '../../lib/motion';

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  narrow?: boolean;
  children: ReactNode;
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  narrow = false,
  children,
}: ModalSheetProps) {
  const startYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-bg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`modal-sheet ${narrow ? 'narrow' : ''}`}
            initial={{ y: 28, opacity: 0, scale: 0.985 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.985 }}
            transition={SPRING_MODAL}
          >
            <button
              type="button"
              className="modal-x"
              aria-label="Cerrar"
              onClick={onClose}
            >
              <X size={16} strokeWidth={2} />
            </button>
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
            <div className="modal-title">{title}</div>
            {subtitle && <div className="modal-sub">{subtitle}</div>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
