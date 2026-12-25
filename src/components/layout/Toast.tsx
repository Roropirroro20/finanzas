import { AnimatePresence, motion } from 'framer-motion';
import type { ToastItem } from '../../types/finance';

interface ToastProps {
  toast: ToastItem | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div className="toast-wrap" aria-live="polite">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            className={`toast ${toast.tone ?? 'default'}`}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
