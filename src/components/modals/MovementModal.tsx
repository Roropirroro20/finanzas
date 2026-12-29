import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CATEGORIES_IN, CATEGORIES_OUT, getCat, METHODS } from '../../lib/constants';
import {
  calcInstallmentFromTea,
  calcInstallmentFromTotal,
  getFrequentTemplates,
  isRealFlow,
} from '../../lib/calculations';
import { dateStrForMonth, realMonthKey } from '../../lib/dates';
import { getSavedMethod, setSavedMethod } from '../../lib/storage';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { fmt } from '../../lib/format';
import {
  ACCORDION_SPRING,
  ACCORDION_VARIANTS,
  primaryInteractiveProps,
} from '../../lib/motion';
import { ModalSheet } from '../ui/ModalSheet';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { Currency, InstallmentPlan, Transaction, TxType } from '../../types/finance';
import type { InstallmentPurchaseInput, MovementInput } from '../../hooks/useFinanceStore';

type TermChoice = '3' | '6' | '12' | '24' | 'other';
type InterestMode = 'none' | 'with';
type InterestSource = 'tea' | 'total';

interface MovementModalProps {
  open: boolean;
  editing: Transaction | null;
  monthDate: Date;
  transactions: Transaction[];
  fxRate: number;
  busy: boolean;
  onClose: () => void;
  onSave: (input: MovementInput) => Promise<boolean>;
  onSaveInstallment: (input: InstallmentPurchaseInput) => Promise<boolean>;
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
  onSaveInstallment,
  onDelete,
  onNotify,
}: MovementModalProps) {
  const { fmtCurrency } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [isDup, setIsDup] = useState(false);
  const [type, setType] = useState<TxType>('out');
  const [currency, setCurrency] = useState<Currency>('PEN');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('comida');
  const [method, setMethod] = useState('efectivo');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');

  // Installment purchase states (only when creating a new expense)
  const [isInstallment, setIsInstallment] = useState(false);
  const [prevMethodBeforeInst, setPrevMethodBeforeInst] = useState<string | null>(null);
  const [termChoice, setTermChoice] = useState<TermChoice>('6');
  const [customTerm, setCustomTerm] = useState('');
  const [interestMode, setInterestMode] = useState<InterestMode>('none');
  const [interestSource, setInterestSource] = useState<InterestSource>('tea');
  const [teaInput, setTeaInput] = useState('');
  const [totalInput, setTotalInput] = useState('');
  const [registerFirstNow, setRegisterFirstNow] = useState(true);
  const [firstNowTouched, setFirstNowTouched] = useState(false);

  const amountRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setIsDup(false);
    setIsInstallment(false);
    setPrevMethodBeforeInst(null);
    setTermChoice('6');
    setCustomTerm('');
    setInterestMode('none');
    setInterestSource('tea');
    setTeaInput('');
    setTotalInput('');
    setFirstNowTouched(false);
    if (editing) {
      setEditId(editing.id);
      setType(editing.type);
      setCurrency(editing.currency ?? 'PEN');
      setAmount(String(editing.currency === 'USD' && editing.origAmount ? editing.origAmount : editing.amount));
      setCategory(editing.category);
      setMethod(editing.method || 'efectivo');
      setDescription(editing.description || '');
      setDate(editing.date);
      setRegisterFirstNow(editing.date.slice(0, 7) <= realMonthKey());
    } else {
      const defDate = dateStrForMonth(monthDate);
      setEditId(undefined);
      setType('out');
      setCurrency('PEN');
      setAmount('');
      setCategory('comida');
      setMethod(getSavedMethod('out'));
      setDescription('');
      setDate(defDate);
      setRegisterFirstNow(defDate.slice(0, 7) <= realMonthKey());
      setTimeout(() => amountRef.current?.focus(), 200);
    }
  }, [open, editing, monthDate]);

  const canUseInstallment = !editId && type === 'out';
  const showInstallmentPanel = canUseInstallment && isInstallment;
  const curSym = currency === 'USD' ? '$' : 'S/';

  const principal = parseFloat(amount);
  const months = termChoice === 'other' ? parseInt(customTerm, 10) : parseInt(termChoice, 10);
  const parsedTea = parseFloat(teaInput);
  const parsedTotal = parseFloat(totalInput);

  const installmentPlan: InstallmentPlan | null = useMemo(() => {
    if (
      !showInstallmentPanel ||
      !Number.isFinite(principal) ||
      principal <= 0 ||
      !Number.isInteger(months) ||
      months < 2
    ) {
      return null;
    }
    if (interestMode === 'none') {
      return calcInstallmentFromTea(principal, months, 0);
    }
    if (interestSource === 'tea') {
      return Number.isFinite(parsedTea) && parsedTea >= 0
        ? calcInstallmentFromTea(principal, months, parsedTea)
        : calcInstallmentFromTea(principal, months, 0);
    }
    return Number.isFinite(parsedTotal) && parsedTotal > 0
      ? calcInstallmentFromTotal(principal, months, parsedTotal)
      : null;
  }, [showInstallmentPanel, principal, months, interestMode, interestSource, parsedTea, parsedTotal]);

  const displayedTea =
    interestSource === 'tea'
      ? teaInput
      : installmentPlan && Number.isFinite(parsedTotal) && parsedTotal >= principal
        ? String(installmentPlan.teaPct)
        : '';

  const displayedTotal =
    interestSource === 'total'
      ? totalInput
      : installmentPlan && teaInput.trim() !== '' && Number.isFinite(parsedTea) && parsedTea >= 0
        ? installmentPlan.totalPayable.toFixed(2)
        : '';

  const totalBelowPrincipal =
    showInstallmentPanel &&
    interestMode === 'with' &&
    interestSource === 'total' &&
    totalInput.trim() !== '' &&
    Number.isFinite(parsedTotal) &&
    Number.isFinite(principal) &&
    parsedTotal < principal;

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
    if (nextType === 'in') {
      setIsInstallment(false);
    }
    const nextCats = nextType === 'out' ? CATEGORIES_OUT : CATEGORIES_IN;
    if (!nextCats.some((c) => c.id === category)) {
      setCategory(nextCats[0].id);
    }
    if (!editId) {
      setMethod(getSavedMethod(nextType));
    }
  };

  const handleToggleInstallment = () => {
    const next = !isInstallment;
    setIsInstallment(next);
    if (next) {
      setPrevMethodBeforeInst(method);
      if (method !== 'credito') setMethod('credito');
      if (!firstNowTouched) {
        const refDate = date || dateStrForMonth(monthDate);
        setRegisterFirstNow(refDate.slice(0, 7) <= realMonthKey());
      }
    } else if (prevMethodBeforeInst) {
      setMethod(prevMethodBeforeInst);
      setPrevMethodBeforeInst(null);
    }
  };

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!firstNowTouched && nextDate) {
      setRegisterFirstNow(nextDate.slice(0, 7) <= realMonthKey());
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
    if (!isInstallment && match.method && match.method !== method && METHODS.some((m) => m.id === match.method)) {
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

    if (showInstallmentPanel) {
      if (!description.trim()) {
        onNotify('Escribe una descripción para identificar la compra en cuotas', 'warn');
        return;
      }
      if (!Number.isInteger(months) || months < 2 || months > 120) {
        onNotify('Ingresa un plazo válido (mínimo 2 cuotas)', 'warn');
        return;
      }
      if (interestMode === 'with') {
        if (totalBelowPrincipal) {
          onNotify('El total a pagar no puede ser menor al monto de la compra', 'warn');
          return;
        }
        if (interestSource === 'tea' && (teaInput.trim() === '' || !Number.isFinite(parsedTea) || parsedTea < 0)) {
          onNotify('Ingresa la TEA (%) o el monto total final', 'warn');
          return;
        }
        if (
          interestSource === 'total' &&
          (totalInput.trim() === '' || !Number.isFinite(parsedTotal) || parsedTotal < raw)
        ) {
          onNotify('Ingresa un monto total final válido', 'warn');
          return;
        }
      }
      if (!installmentPlan) {
        onNotify('Revisa los datos de las cuotas', 'warn');
        return;
      }
      setSavedMethod(type, method);
      const ok = await onSaveInstallment({
        description: description.trim(),
        principal: installmentPlan.principal,
        monthlyAmount: installmentPlan.monthlyPayment,
        totalPayable: installmentPlan.totalPayable,
        totalInterest: installmentPlan.totalInterest,
        termMonths: installmentPlan.months,
        withInterest: installmentPlan.withInterest,
        tea: installmentPlan.withInterest ? installmentPlan.teaPct : 0,
        currency,
        category,
        method,
        date: date || dateStrForMonth(monthDate),
        registerFirstNow,
      });
      if (ok) onClose();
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
    setIsInstallment(false);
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

        {templates.length > 0 && !showInstallmentPanel && (
          <div className="quick-wrap">
            <div className="quick-lbl">Frecuentes (1 toque)</div>
            <div className="quick-chips">
              {templates.map((tp) => {
                const c = getCat(tp.category);
                const amtTxt = tp.currency === 'USD' && tp.origAmount ? fmtCurrency(tp.origAmount, 'USD') : fmtCurrency(tp.amount);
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
          <span className="cur">{curSym}</span>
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

        {showInstallmentPanel && (
          <div className="inst-amount-cap">Monto total al contado de la compra</div>
        )}

        {currency === 'USD' && (
          <div className="fx-hint">
            Se convertirá a soles · 1 USD = <strong>S/ {fmt(fxRate)}</strong>
          </div>
        )}

        {canUseInstallment && (
          <div className={`inst-card ${showInstallmentPanel ? 'active' : ''}`}>
            <div className="inst-toggle-row">
              <div className="inst-toggle-text">
                <div className="inst-toggle-title">¿Fue compra en cuotas?</div>
                <div className="inst-toggle-sub">
                  {showInstallmentPanel
                    ? 'Se guarda como gasto fijo con plazo en tus cuentas.'
                    : 'Divide una compra mes a mes con o sin intereses.'}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isInstallment}
                aria-label="¿Fue compra en cuotas?"
                className={`switch-pill ${isInstallment ? 'on' : ''}`}
                onClick={handleToggleInstallment}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {showInstallmentPanel && (
                <motion.div
                  key="inst-panel"
                  className="inst-panel"
                  variants={ACCORDION_VARIANTS}
                  initial={prefersReducedMotion ? { opacity: 1 } : 'collapsed'}
                  animate={prefersReducedMotion ? { opacity: 1 } : 'expanded'}
                  exit={prefersReducedMotion ? { opacity: 0 } : 'collapsed'}
                  transition={prefersReducedMotion ? { duration: 0 } : ACCORDION_SPRING}
                >
                  <div className={termChoice === 'other' ? 'field-row' : ''}>
                    <div className="field">
                      <label htmlFor="movInstTerm">Plazo</label>
                      <select
                        id="movInstTerm"
                        value={termChoice}
                        onChange={(e) => setTermChoice(e.target.value as TermChoice)}
                      >
                        <option value="3">3 cuotas (3 meses)</option>
                        <option value="6">6 cuotas (6 meses)</option>
                        <option value="12">12 cuotas (12 meses)</option>
                        <option value="24">24 cuotas (24 meses)</option>
                        <option value="other">Otro</option>
                      </select>
                    </div>
                    {termChoice === 'other' && (
                      <div className="field">
                        <label htmlFor="movInstCustom">N.º de cuotas</label>
                        <input
                          id="movInstCustom"
                          type="number"
                          inputMode="numeric"
                          min="2"
                          max="120"
                          step="1"
                          placeholder="Ej: 9"
                          value={customTerm}
                          onChange={(e) => setCustomTerm(e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  <SegmentedControl<InterestMode>
                    layoutId="mov-inst-int-seg"
                    full
                    value={interestMode}
                    onChange={(next) => {
                      setInterestMode(next);
                      if (next === 'none') {
                        setTeaInput('');
                        setTotalInput('');
                        setInterestSource('tea');
                      }
                    }}
                    options={[
                      { value: 'none', label: 'Sin intereses' },
                      { value: 'with', label: 'Con intereses' },
                    ]}
                  />

                  {interestMode === 'with' && (
                    <div>
                      <div className="field-row">
                        <div className="field">
                          <label htmlFor="movInstTea">TEA / TCEA (% anual)</label>
                          <input
                            id="movInstTea"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            placeholder="Ej: 45"
                            value={displayedTea}
                            onChange={(e) => {
                              setInterestSource('tea');
                              setTeaInput(e.target.value);
                            }}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="movInstTotal">Total final ({curSym})</label>
                          <input
                            id="movInstTotal"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            placeholder={Number.isFinite(principal) && principal > 0 ? principal.toFixed(2) : '0.00'}
                            value={displayedTotal}
                            onChange={(e) => {
                              setInterestSource('total');
                              setTotalInput(e.target.value);
                            }}
                          />
                        </div>
                      </div>
                      <div className={`field-hint ${totalBelowPrincipal ? 'warn' : ''}`}>
                        {totalBelowPrincipal
                          ? 'El total final debe ser igual o mayor al monto de la compra.'
                          : 'Sistema francés (cuota fija): ingresa la TEA anual o el monto total final y se sincronizan al instante.'}
                      </div>
                    </div>
                  )}

                  {installmentPlan && (
                    <div className="inst-summary" aria-live="polite">
                      <div className="inst-metric">
                        <div className="im-k">Cuota mensual</div>
                        <div className="im-v">
                          {fmtCurrency(installmentPlan.monthlyPayment, currency)}
                          <span style={{ fontSize: 10.5, fontWeight: 400, opacity: 0.7 }}>/mes</span>
                        </div>
                        {currency === 'USD' && (
                          <div className="im-s">≈ {fmtCurrency(installmentPlan.monthlyPayment * fxRate)}</div>
                        )}
                      </div>
                      <div className="inst-metric">
                        <div className="im-k">Interés total</div>
                        <div className={`im-v ${installmentPlan.totalInterest > 0 ? 'warn' : 'ok'}`}>
                          {fmtCurrency(installmentPlan.totalInterest, currency)}
                        </div>
                        <div className="im-s">
                          {installmentPlan.withInterest ? `TEA ${installmentPlan.teaPct}%` : 'sin intereses'}
                        </div>
                      </div>
                      <div className="inst-metric">
                        <div className="im-k">Total a pagar</div>
                        <div className="im-v">
                          {fmtCurrency(installmentPlan.totalPayable, currency)}
                        </div>
                        <div className="im-s">en {installmentPlan.months} cuotas</div>
                      </div>
                    </div>
                  )}

                  <div className="inst-check-row">
                    <div className="inst-toggle-text">
                      <div className="inst-toggle-title" style={{ fontSize: 12.5 }}>
                        Registrar 1.ª cuota ahora
                      </div>
                      <div className="inst-toggle-sub">
                        {registerFirstNow
                          ? 'Se descontará hoy como la cuota 1 en este mes.'
                          : 'Quedará lista para pagar desde Próximos vencimientos.'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={registerFirstNow}
                      aria-label="Registrar primera cuota ahora"
                      className={`switch-pill ${registerFirstNow ? 'on' : ''}`}
                      onClick={() => {
                        setFirstNowTouched(true);
                        setRegisterFirstNow((v) => !v);
                      }}
                    >
                      <span className="switch-thumb" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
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
            placeholder={showInstallmentPanel ? 'Ej: Celular Samsung, Laptop' : 'Ej: Almuerzo con Óscar'}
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
          <label htmlFor="movDateInput">{showInstallmentPanel ? 'Fecha de la 1.ª cuota' : 'Fecha'}</label>
          <input
            id="movDateInput"
            type="date"
            value={date}
            onChange={(e) => handleDateChange(e.target.value)}
          />
        </div>

        <motion.button
          type="button"
          className="btn green"
          disabled={busy}
          onClick={handleSave}
          {...primaryInteractiveProps(prefersReducedMotion, busy)}
        >
          {busy ? 'Guardando...' : showInstallmentPanel ? 'Guardar en cuotas' : 'Guardar'}
        </motion.button>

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
