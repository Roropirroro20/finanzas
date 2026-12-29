import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { fmt } from '../../lib/format';
import { primaryInteractiveProps } from '../../lib/motion';
import { ModalSheet } from '../ui/ModalSheet';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { Currency, Debt, DebtDirection } from '../../types/finance';
import type { DebtInput } from '../../hooks/useFinanceStore';

interface DebtModalProps {
  open: boolean;
  editing: Debt | null;
  fxRate: number;
  busy: boolean;
  onClose: () => void;
  onSave: (input: DebtInput) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void;
}

export function DebtModal({
  open,
  editing,
  fxRate,
  busy,
  onClose,
  onSave,
  onNotify,
}: DebtModalProps) {
  const [direction, setDirection] = useState<DebtDirection>('owe');
  const prefersReducedMotion = useReducedMotion();
  const [person, setPerson] = useState('');
  const [currency, setCurrency] = useState<Currency>('PEN');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setDirection(editing.direction);
      setPerson(editing.person);
      setCurrency(editing.currency ?? 'PEN');
      setAmount(String(editing.currency === 'USD' && editing.origAmount ? editing.origAmount : editing.amount));
      setDueDate(editing.dueDate || '');
      setNote(editing.note || '');
    } else {
      setDirection('owe');
      setPerson('');
      setCurrency('PEN');
      setAmount('');
      setDueDate('');
      setNote('');
    }
  }, [open, editing]);

  const handleSave = async () => {
    if (!person.trim()) {
      onNotify('Indica la persona o entidad', 'warn');
      return;
    }
    const raw = parseFloat(amount);
    if (!raw || raw <= 0) {
      onNotify('Ingresa un monto válido', 'warn');
      return;
    }
    const ok = await onSave({
      id: editing?.id,
      person,
      amount: raw,
      currency,
      direction,
      dueDate: dueDate || null,
      note,
    });
    if (ok) onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? 'Editar deuda' : 'Nueva deuda'}
      subtitle="Lleva el control de lo que debes o te deben"
    >
      <div style={{ marginBottom: 14 }}>
        <SegmentedControl<DebtDirection>
          layoutId="debt-dir-seg"
          full
          value={direction}
          onChange={setDirection}
          options={[
            { value: 'owe', label: 'Yo debo', tone: 'out' },
            { value: 'owed', label: 'Me deben', tone: 'in' },
          ]}
        />
      </div>

      <div className="field">
        <label htmlFor="debtPerson">Persona / entidad</label>
        <input
          id="debtPerson"
          type="text"
          maxLength={40}
          placeholder="Ej: Mamá, Óscar, Banco"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <div className="field-head">
            <label htmlFor="debtAmt">{currency === 'USD' ? 'Monto ($)' : 'Monto (S/)'}</label>
            <SegmentedControl<Currency>
              layoutId="debt-cur-seg"
              value={currency}
              onChange={setCurrency}
              options={[
                { value: 'PEN', label: 'S/' },
                { value: 'USD', label: '$' },
              ]}
            />
          </div>
          <input
            id="debtAmt"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="debtDue">Vence (opcional)</label>
          <input
            id="debtDue"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
      </div>

      {currency === 'USD' && (
        <div className="fx-hint" style={{ textAlign: 'left', marginTop: -4, marginBottom: 10 }}>
          Se guardará en soles · 1 USD = <strong>S/ {fmt(fxRate)}</strong>
        </div>
      )}

      <div className="field">
        <label htmlFor="debtNote">Nota (opcional)</label>
        <input
          id="debtNote"
          type="text"
          maxLength={80}
          placeholder="Ej: Préstamo para la matrícula"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <motion.button
        type="button"
        className="btn green"
        disabled={busy}
        onClick={handleSave}
        {...primaryInteractiveProps(prefersReducedMotion, busy)}
      >
        {busy ? 'Guardando...' : 'Guardar'}
      </motion.button>
      <button type="button" className="btn ghost" onClick={onClose}>
        Cancelar
      </button>
    </ModalSheet>
  );
}
