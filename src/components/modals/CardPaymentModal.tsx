import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CARD_PAY_METHODS } from '../../lib/constants';
import { dateStrForMonth } from '../../lib/dates';
import { getSavedCardPayMethod, setSavedCardPayMethod } from '../../lib/storage';
import { primaryInteractiveProps } from '../../lib/motion';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { ModalSheet } from '../ui/ModalSheet';
import type { Transaction } from '../../types/finance';
import type { CardPayInput } from '../../hooks/useFinanceStore';

interface CardPaymentModalProps {
  open: boolean;
  editing: Transaction | null;
  monthDate: Date;
  creditSpent: number;
  creditPaid: number;
  creditPending: number;
  busy: boolean;
  onClose: () => void;
  onSave: (input: CardPayInput) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void;
}

export function CardPaymentModal({
  open,
  editing,
  monthDate,
  creditSpent,
  creditPaid,
  creditPending,
  busy,
  onClose,
  onSave,
  onDelete,
  onNotify,
}: CardPaymentModalProps) {
  const { fmtCurrency } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('debito');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const amountRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setAmount(String(editing.amount));
      setMethod(CARD_PAY_METHODS.some((m) => m.id === editing.method) ? (editing.method as string) : 'debito');
      setDescription(editing.description || '');
      setDate(editing.date);
    } else {
      setAmount(creditPending > 0 ? String(creditPending) : '');
      setMethod(getSavedCardPayMethod());
      setDescription('');
      setDate(dateStrForMonth(monthDate));
      setTimeout(() => amountRef.current?.focus(), 200);
    }
  }, [open, editing, creditPending, monthDate]);

  const handleSave = async () => {
    const raw = parseFloat(amount);
    if (!raw || raw <= 0) {
      onNotify('Ingresa un monto válido', 'warn');
      return;
    }
    setSavedCardPayMethod(method);
    const ok = await onSave({
      id: editing?.id,
      amount: raw,
      method,
      description,
      date: date || dateStrForMonth(monthDate),
    });
    if (ok) onClose();
  };

  const handleDelete = async () => {
    if (!editing) return;
    if (!window.confirm('¿Eliminar este pago de tarjeta?')) return;
    const ok = await onDelete(editing.id);
    if (ok) onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? 'Editar pago de tarjeta' : 'Pago de tarjeta'}
      subtitle="Salda tu tarjeta de crédito sin duplicar tus egresos del mes"
    >
      {creditPending > 0 ? (
        <div className="cardpay-hint">
          <span>Pendiente en T. Crédito este mes</span>
          <strong>{fmtCurrency(creditPending)}</strong>
        </div>
      ) : creditPaid > 0 && creditSpent > 0 ? (
        <div className="cardpay-hint">
          <span>✓ Tarjeta del mes cubierta</span>
          <strong>{fmtCurrency(creditPaid)}</strong>
        </div>
      ) : null}

      <div className="amount-box">
        <span className="cur">S/</span>
        <input
          ref={amountRef}
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          placeholder="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      <div className="field">
        <label>¿Con qué lo pagaste?</label>
        <div className="method-picker">
          {CARD_PAY_METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`method-pick ${method === m.id ? 'active' : ''}`}
              onClick={() => setMethod(m.id)}
            >
              <span>{m.icon}</span>
              <span>{m.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="cardPayDesc">Descripción</label>
        <input
          id="cardPayDesc"
          type="text"
          maxLength={80}
          placeholder="Ej: Pago tarjeta BCP / Interbank"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="cardPayDate">Fecha</label>
        <input
          id="cardPayDate"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <motion.button
        type="button"
        className="btn green"
        disabled={busy}
        onClick={handleSave}
        {...primaryInteractiveProps(prefersReducedMotion, busy)}
      >
        {busy ? 'Guardando...' : editing ? 'Guardar cambios' : 'Registrar pago'}
      </motion.button>

      {editing && (
        <div className="btn-row">
          <button type="button" className="btn danger" disabled={busy} onClick={handleDelete}>
            Eliminar pago
          </button>
        </div>
      )}

      <button type="button" className="btn ghost" onClick={onClose}>
        Cancelar
      </button>
    </ModalSheet>
  );
}
