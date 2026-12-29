import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { fmt } from '../../lib/format';
import { primaryInteractiveProps } from '../../lib/motion';
import { ModalSheet } from '../ui/ModalSheet';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { Currency, SpecificGoal } from '../../types/finance';
import type { SpecificGoalInput } from '../../hooks/useFinanceStore';

interface GoalModalProps {
  open: boolean;
  editing: SpecificGoal | null;
  fxRate: number;
  busy: boolean;
  onClose: () => void;
  onSave: (input: SpecificGoalInput) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void;
}

export function GoalModal({
  open,
  editing,
  fxRate,
  busy,
  onClose,
  onSave,
  onNotify,
}: GoalModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<Currency>('PEN');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('0');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setCurrency(editing.currency ?? 'PEN');
      setTarget(String(editing.currency === 'USD' && editing.origTarget ? editing.origTarget : editing.target));
      setCurrent(String(editing.currency === 'USD' && editing.origCurrent !== undefined && editing.origCurrent !== null ? editing.origCurrent : editing.current));
    } else {
      setName('');
      setCurrency('PEN');
      setTarget('');
      setCurrent('0');
    }
  }, [open, editing]);

  const handleSave = async () => {
    if (!name.trim()) {
      onNotify('Ponle un nombre', 'warn');
      return;
    }
    const rawT = parseFloat(target);
    if (!rawT || rawT <= 0) {
      onNotify('Ingresa un objetivo válido', 'warn');
      return;
    }
    const rawC = parseFloat(current) || 0;
    const ok = await onSave({
      id: editing?.id,
      name,
      target: rawT,
      current: Math.max(0, rawC),
      currency,
    });
    if (ok) onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? 'Editar meta' : 'Nueva meta de ahorro'}
      subtitle="Define hacia qué estás ahorrando"
    >
      <div className="field">
        <label htmlFor="goalName">Nombre</label>
        <input
          id="goalName"
          type="text"
          maxLength={40}
          placeholder="Ej: Laptop, viaje a Cusco, emergencia"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="field-head" style={{ marginBottom: 12 }}>
        <label>Moneda</label>
        <SegmentedControl<Currency>
          layoutId="goal-cur-seg"
          value={currency}
          onChange={setCurrency}
          options={[
            { value: 'PEN', label: 'S/ Soles' },
            { value: 'USD', label: '$ Dólares' },
          ]}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="goalTarget">{currency === 'USD' ? 'Objetivo ($)' : 'Objetivo (S/)'}</label>
          <input
            id="goalTarget"
            type="number"
            min="1"
            step="10"
            inputMode="decimal"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="goalCurrent">{currency === 'USD' ? 'Ahorrado ($)' : 'Ahorrado (S/)'}</label>
          <input
            id="goalCurrent"
            type="number"
            min="0"
            step="10"
            inputMode="decimal"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
      </div>

      {currency === 'USD' && (
        <div className="fx-hint" style={{ textAlign: 'left', marginTop: -4, marginBottom: 10 }}>
          Se guardará en soles · 1 USD = <strong>S/ {fmt(fxRate)}</strong>
        </div>
      )}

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
