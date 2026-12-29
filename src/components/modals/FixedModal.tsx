import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CATEGORIES_OUT, METHODS } from '../../lib/constants';
import { clampDueDay } from '../../lib/dates';
import { fmt } from '../../lib/format';
import { primaryInteractiveProps } from '../../lib/motion';
import { ModalSheet } from '../ui/ModalSheet';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { Currency, FixedExpense } from '../../types/finance';
import type { FixedInput } from '../../hooks/useFinanceStore';

interface FixedModalProps {
  open: boolean;
  editing: FixedExpense | null;
  fxRate: number;
  busy: boolean;
  onClose: () => void;
  onSave: (input: FixedInput) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void;
}

export function FixedModal({
  open,
  editing,
  fxRate,
  busy,
  onClose,
  onSave,
  onNotify,
}: FixedModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<Currency>('PEN');
  const [amount, setAmount] = useState('');
  const [firstDate, setFirstDate] = useState('');
  const [origDate, setOrigDate] = useState('');
  const [term, setTerm] = useState('indef');
  const [category, setCategory] = useState('suscripciones');
  const [method, setMethod] = useState('debito');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setCurrency(editing.currency ?? 'PEN');
      setAmount(String(editing.currency === 'USD' && editing.origAmount ? editing.origAmount : editing.amount));
      const refMonth = editing.startMonth || editing.createdMonth || null;
      let prefill = '';
      if (editing.dueDay && refMonth) {
        const [ry, rm] = refMonth.split('-').map(Number);
        const dd = clampDueDay(ry, rm - 1, editing.dueDay);
        prefill = `${ry}-${String(rm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
      } else if (editing.dueDay) {
        const now = new Date();
        const dd = clampDueDay(now.getFullYear(), now.getMonth(), editing.dueDay);
        prefill = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
      }
      setFirstDate(prefill);
      setOrigDate(prefill);
      setTerm(editing.termMonths ? String(editing.termMonths) : 'indef');
      setCategory(editing.category);
      setMethod(editing.method || 'debito');
    } else {
      setName('');
      setCurrency('PEN');
      setAmount('');
      setFirstDate('');
      setOrigDate('');
      setTerm('indef');
      setCategory('suscripciones');
      setMethod('debito');
    }
  }, [open, editing]);

  const handleSave = async () => {
    if (!name.trim()) {
      onNotify('Ponle un nombre', 'warn');
      return;
    }
    const raw = parseFloat(amount);
    if (!raw || raw <= 0) {
      onNotify('Ingresa un monto válido', 'warn');
      return;
    }
    const termMonths = term === 'indef' ? null : parseInt(term, 10);
    const ok = await onSave({
      id: editing?.id,
      name,
      amount: raw,
      currency,
      firstDate: firstDate || null,
      dateChanged: firstDate !== origDate,
      termMonths,
      category,
      method,
    });
    if (ok) onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? 'Editar gasto fijo' : 'Nuevo gasto fijo'}
      subtitle="Un pago recurrente cada mes según su vigencia"
    >
      <div className="field">
        <label htmlFor="fixedName">Nombre</label>
        <input
          id="fixedName"
          type="text"
          maxLength={80}
          placeholder="Ej: Netflix, Teléfono, Alquiler"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <div className="field-head">
            <label htmlFor="fixedAmt">{currency === 'USD' ? 'Monto ($)' : 'Monto (S/)'}</label>
            <SegmentedControl<Currency>
              layoutId="fixed-cur-seg"
              value={currency}
              onChange={setCurrency}
              options={[
                { value: 'PEN', label: 'S/' },
                { value: 'USD', label: '$' },
              ]}
            />
          </div>
          <input
            id="fixedAmt"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="fixedDate">Primer pago</label>
          <input
            id="fixedDate"
            type="date"
            value={firstDate}
            onChange={(e) => setFirstDate(e.target.value)}
          />
        </div>
      </div>

      {currency === 'USD' && (
        <div className="fx-hint" style={{ textAlign: 'left', marginTop: -4, marginBottom: 10 }}>
          Se convertirá a soles al pagar · 1 USD = <strong>S/ {fmt(fxRate)}</strong>
        </div>
      )}

      <div className="field">
        <label htmlFor="fixedTerm">¿Por cuánto tiempo?</label>
        <select id="fixedTerm" value={term} onChange={(e) => setTerm(e.target.value)}>
          <option value="indef">Indefinido (hasta que lo borre)</option>
          <option value="3">3 meses</option>
          <option value="6">6 meses</option>
          <option value="12">12 meses</option>
          <option value="18">18 meses</option>
          <option value="24">24 meses</option>
          <option value="36">36 meses</option>
          {editing?.termMonths &&
            ![3, 6, 12, 18, 24, 36].includes(editing.termMonths) && (
              <option value={String(editing.termMonths)}>{editing.termMonths} meses</option>
            )}
        </select>
        <div className="field-hint">
          Si eliges un plazo, el gasto dejará de mostrarse en meses posteriores pero conserva su historial.
        </div>
      </div>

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
        <label>Método habitual</label>
        <div className="method-picker">
          {METHODS.map((m) => (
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
