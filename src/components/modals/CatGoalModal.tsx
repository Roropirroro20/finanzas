import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CATEGORIES_OUT, getCat } from '../../lib/constants';
import { spentInCatMonth } from '../../lib/calculations';
import { addMonthsKey, monthKey } from '../../lib/dates';
import { primaryInteractiveProps } from '../../lib/motion';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { ModalSheet } from '../ui/ModalSheet';
import type { MonthlyGoal, Transaction } from '../../types/finance';

interface CatGoalModalProps {
  open: boolean;
  editing: MonthlyGoal | null;
  monthDate: Date;
  transactions: Transaction[];
  busy: boolean;
  onClose: () => void;
  onSave: (input: { id?: string; category: string; limit: number }) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void;
}

export function CatGoalModal({
  open,
  editing,
  monthDate,
  transactions,
  busy,
  onClose,
  onSave,
  onNotify,
}: CatGoalModalProps) {
  const { fmtCurrency } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const [category, setCategory] = useState('comida');
  const [limit, setLimit] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setCategory(editing.category);
      setLimit(String(editing.limit));
    } else {
      setCategory('comida');
      setLimit('');
    }
  }, [open, editing]);

  const prevKey = addMonthsKey(monthKey(monthDate), -1);
  const lastMonthSpent = spentInCatMonth(transactions, category, prevKey);

  const handleSave = async () => {
    const val = parseFloat(limit);
    if (!val || val <= 0) {
      onNotify('Ingresa un límite válido', 'warn');
      return;
    }
    const ok = await onSave({ id: editing?.id, category, limit: val });
    if (ok) onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? 'Editar meta de gasto' : 'Nueva meta de gasto'}
      subtitle="Fija un límite mensual para una categoría"
    >
      <div className="field">
        <label>Categoría</label>
        <div className="cat-picker">
          {CATEGORIES_OUT.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`cat-pick ${category === c.id ? 'active' : ''}`}
              onClick={() => setCategory(c.id)}
            >
              <span className="cp-ic">{c.icon}</span>
              <span className="cp-nm">{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="catGoalLimit">Límite del mes (S/)</label>
        <input
          id="catGoalLimit"
          type="number"
          min="1"
          step="0.01"
          inputMode="decimal"
          placeholder="Ej: 400"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
        />
        {lastMonthSpent > 0 && (
          <div className="field-hint">
            El mes pasado gastaste <strong className="num">{fmtCurrency(lastMonthSpent)}</strong> en{' '}
            {getCat(category).name}.
          </div>
        )}
      </div>

      <motion.button
        type="button"
        className="btn green"
        disabled={busy}
        onClick={handleSave}
        {...primaryInteractiveProps(prefersReducedMotion, busy)}
      >
        {busy ? 'Guardando...' : 'Guardar meta'}
      </motion.button>
      <button type="button" className="btn ghost" onClick={onClose}>
        Cancelar
      </button>
    </ModalSheet>
  );
}
