import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES_IN, CATEGORIES_OUT, getCat, METHODS } from '../../lib/constants';
import { getFrequentTemplates, isRealFlow } from '../../lib/calculations';
import { dateStrForMonth } from '../../lib/dates';
import { fmt } from '../../lib/format';
import { getSavedMethod, setSavedMethod } from '../../lib/storage';
import { ModalSheet } from '../ui/ModalSheet';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { Currency, Transaction, TxType } from '../../types/finance';
import type { MovementInput } from '../../hooks/useFinanceStore';

interface MovementModalProps {
  open: boolean;
  editing: Transaction | null;
  monthDate: Date;
  transactions: Transaction[];
  fxRate: number;
  busy: boolean;
  onClose: () => void;
  onSave: (input: MovementInput) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void;
}

export function MovementModal({
  open,
  editing,
  monthDate,
  transactions,
  fxRate,
  busy,
  onClose,
  onSave,
  onDelete,
  onNotify,
}: MovementModalProps) {
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [isDup, setIsDup] = useState(false);
  const [type, setType] = useState<TxType>('out');
  const [currency, setCurrency] = useState<Currency>('PEN');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('comida');
  const [method, setMethod] = useState('efectivo');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const amountRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setIsDup(false);
    if (editing) {
      setEditId(editing.id);
      setType(editing.type);
      setCurrency(editing.currency ?? 'PEN');
      setAmount(String(editing.currency === 'USD' && editing.origAmount ? editing.origAmount : editing.amount));
      setCategory(editing.category);
      setMethod(editing.method || 'efectivo');
      setDescription(editing.description || '');
      setDate(editing.date);
    } else {
      setEditId(undefined);
      setType('out');
      setCurrency('PEN');
      setAmount('');
      setCategory('comida');
      setMethod(getSavedMethod('out'));
      setDescription('');
      setDate(dateStrForMonth(monthDate));
      setTimeout(() => amountRef.current?.focus(), 200);
    }
  }, [open, editing, monthDate]);

  const cats = type === 'out' ? CATEGORIES_OUT : CATEGORIES_IN;
  const templates = useMemo(
    () => (editId || isDup ? [] : getFrequentTemplates(transactions, type)),
    [transactions, type, editId, isDup]
  );

  const descSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    [...transactions]
      .filter((t) => isRealFlow(t) && t.type === type && (t.description ?? '').trim())
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0) || b.date.localeCompare(a.date))
      .forEach((t) => {
        const d = (t.description ?? '').trim();
        const k = d.toLowerCase();
        if (!seen.has(k) && list.length < 25) {
          seen.add(k);
          list.push(d);
        }
      });
    return list;
  }, [transactions, type]);

  const handleTypeChange = (nextType: TxType) => {
    setType(nextType);
    const nextCats = nextType === 'out' ? CATEGORIES_OUT : CATEGORIES_IN;
    if (!nextCats.some((c) => c.id === category)) {
      setCategory(nextCats[0].id);
    }
    if (!editId) {
      setMethod(getSavedMethod(nextType));
    }
  };

  const applyAutofill = (val: string) => {
    if (editId) return;
    const clean = val.trim().toLowerCase();
    if (!clean) return;
    const match = [...transactions]
      .filter((t) => isRealFlow(t) && t.type === type && (t.description ?? '').trim().toLowerCase() === clean)
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0) || b.date.localeCompare(a.date))[0];
    if (!match) return;
    let changed = false;
    if (match.category && match.category !== category && cats.some((c) => c.id === match.category)) {
      setCategory(match.category);
      changed = true;
    }
    if (match.method && match.method !== method && METHODS.some((m) => m.id === match.method)) {
      setMethod(match.method);
      changed = true;
    }
    if (changed) onNotify('Categoría y método sugeridos', 'default');
  };

  const handleSave = async () => {
    const raw = parseFloat(amount);
    if (!raw || raw <= 0) {
      onNotify('Ingresa un monto válido', 'warn');
      return;
    }
    setSavedMethod(type, method);
    const ok = await onSave({
      id: editId,
      type,
      amount: raw,
      currency,
      category,
      method,
      description,
      date: date || dateStrForMonth(monthDate),
    });
    if (ok) onClose();
  };

  const handleDuplicate = () => {
    setEditId(undefined);
    setIsDup(true);
    setDate(dateStrForMonth(monthDate));
    amountRef.current?.focus();
    onNotify('Ajusta si deseas y toca Guardar', 'default');
  };

  const handleDelete = async () => {
    if (!editId) return;
    if (!window.confirm('¿Eliminar este movimiento?')) return;
    const ok = await onDelete(editId);
    if (ok) onClose();
  };

  const title = editId ? 'Editar movimiento' : isDup ? 'Duplicar movimiento' : 'Nuevo movimiento';

  return (
    <ModalSheet open={open} onClose={onClose} title={title} subtitle="Registra un ingreso o egreso del mes">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SegmentedControl<TxType>
          layoutId="mov-type-seg"
          full
          value={type}
          onChange={handleTypeChange}
          options={[
            { value: 'out', label: 'Egreso', tone: 'out' },
            { value: 'in', label: 'Ingreso', tone: 'in' },
          ]}
        />

        {templates.length > 0 && (
          <div className="quick-wrap">
            <div className="quick-lbl">Frecuentes (1 toque)</div>
            <div className="quick-chips">
              {templates.map((tp) => {
                const c = getCat(tp.category);
                const amtTxt = tp.currency === 'USD' && tp.origAmount ? `$ ${fmt(tp.origAmount)}` : `S/ ${fmt(tp.amount)}`;
                return (
                  <button
                    key={`${tp.description}-${tp.category}`}
                    type="button"
                    className="quick-chip"
                    onClick={() => {
                      setCategory(tp.category);
                      setMethod(tp.method || getSavedMethod(type));
                      setCurrency(tp.currency);
                      setAmount(String(tp.currency === 'USD' && tp.origAmount ? tp.origAmount : tp.amount));
                      setDescription(tp.description);
                      amountRef.current?.focus();
                    }}
                  >
                    <span>{c.icon}</span>
                    <span>{tp.description}</span>
                    <span className="qc-amt">{amtTxt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
          <SegmentedControl<Currency>
            layoutId="mov-cur-seg"
            value={currency}
            onChange={setCurrency}
            options={[
              { value: 'PEN', label: 'S/ Soles' },
              { value: 'USD', label: '$ Dólares' },
            ]}
          />
        </div>

        <div className="amount-box">
          <span className="cur">{currency === 'USD' ? '$' : 'S/'}</span>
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

        {currency === 'USD' && (
          <div className="fx-hint">
            Se convertirá a soles · 1 USD = <strong>S/ {fmt(fxRate)}</strong>
          </div>
        )}

        <div className="field">
          <label>Categoría</label>
          <div className="cat-picker">
            {cats.map((c) => (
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
          <label>{type === 'out' ? 'Método de pago' : '¿Cómo lo recibiste?'}</label>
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

        <div className="field">
          <label htmlFor="movDescInput">Descripción</label>
          <input
            id="movDescInput"
            type="text"
            maxLength={80}
            list="movDescDatalist"
            autoComplete="off"
            placeholder="Ej: Almuerzo con Óscar"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              applyAutofill(e.target.value);
            }}
            onBlur={(e) => applyAutofill(e.target.value)}
          />
          <datalist id="movDescDatalist">
            {descSuggestions.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </div>

        <div className="field">
          <label htmlFor="movDateInput">Fecha</label>
          <input
            id="movDateInput"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <button type="button" className="btn green" disabled={busy} onClick={handleSave}>
          {busy ? 'Guardando...' : 'Guardar'}
        </button>

        {editId && (
          <div className="btn-row">
            <button type="button" className="btn secondary" onClick={handleDuplicate}>
              Duplicar
            </button>
            <button type="button" className="btn danger" disabled={busy} onClick={handleDelete}>
              Eliminar
            </button>
          </div>
        )}

        <button type="button" className="btn ghost" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </ModalSheet>
  );
}
