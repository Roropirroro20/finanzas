import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ALL_CATS, CATEGORIES_IN, CATEGORIES_OUT, getCat, getMethod, METHODS } from '../lib/constants';
import { getMonthTx, isRealFlow } from '../lib/calculations';
import { fdLong } from '../lib/dates';
import { numVal, round2 } from '../lib/format';
import { AmountDisplay } from '../components/ui/AmountDisplay';
import { MovementRow } from '../components/ui/MovementRow';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import type { Transaction } from '../types/finance';

type TypeFilter = 'all' | 'in' | 'out';

interface MovimientosViewProps {
  transactions: Transaction[];
  monthDate: Date;
  initialCategory?: string;
  onConsumeInitialCategory: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export function MovimientosView({
  transactions,
  monthDate,
  initialCategory,
  onConsumeInitialCategory,
  onEditTx,
  onDeleteTx,
}: MovimientosViewProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (initialCategory) {
      setTypeFilter('out');
      setCatFilter(initialCategory);
      setMethodFilter('all');
      onConsumeInitialCategory();
    }
  }, [initialCategory, onConsumeInitialCategory]);

  const cats = typeFilter === 'in' ? CATEGORIES_IN : typeFilter === 'out' ? CATEGORIES_OUT : ALL_CATS;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return getMonthTx(transactions, monthDate)
      .filter((t) => {
        if (typeFilter !== 'all' && !(isRealFlow(t) && t.type === typeFilter)) return false;
        if (catFilter !== 'all' && !(isRealFlow(t) && t.category === catFilter)) return false;
        if (methodFilter !== 'all' && (t.method || 'efectivo') !== methodFilter) return false;
        if (q) {
          const catName = t.isCardPayment ? 'pago tarjeta credito tc' : getCat(t.category).name.toLowerCase();
          const methodName = getMethod(t.method).name.toLowerCase();
          const desc = (t.description || '').toLowerCase();
          if (!desc.includes(q) && !catName.includes(q) && !methodName.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [transactions, monthDate, typeFilter, catFilter, methodFilter, query]);

  const subtotal = useMemo(() => {
    if (typeFilter === 'in') {
      return round2(filtered.reduce((a, t) => a + (isRealFlow(t) ? numVal(t.amount) : 0), 0));
    }
    if (typeFilter === 'out') {
      return round2(-filtered.reduce((a, t) => a + (isRealFlow(t) ? numVal(t.amount) : 0), 0));
    }
    return round2(
      filtered.reduce((a, t) => a + (isRealFlow(t) ? (t.type === 'in' ? 1 : -1) * numVal(t.amount) : 0), 0)
    );
  }, [filtered, typeFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    filtered.forEach((t) => {
      const list = map.get(t.date) ?? [];
      list.push(t);
      map.set(t.date, list);
    });
    return [...map.entries()];
  }, [filtered]);

  const hasFilters = typeFilter !== 'all' || catFilter !== 'all' || methodFilter !== 'all' || query.trim() !== '';

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-eyebrow">Historial del mes</div>
          <h1 className="view-title">Movimientos</h1>
        </div>
        <div className="subtotal-pill">
          <span>
            {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
          </span>
          <strong className={subtotal > 0 ? 'pos' : subtotal < 0 ? 'neg' : ''}>
            <AmountDisplay value={subtotal} signed showPlus />
          </strong>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-row">
          <div className="search-box">
            <Search size={15} className="search-ic" />
            <input
              type="text"
              placeholder="Buscar descripción, categoría o método..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Limpiar búsqueda"
                onClick={() => setQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <SegmentedControl<TypeFilter>
            layoutId="mov-filter-seg"
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setCatFilter('all');
            }}
            options={[
              { value: 'all', label: 'Todos' },
              { value: 'in', label: 'Ingresos', tone: 'in' },
              { value: 'out', label: 'Egresos', tone: 'out' },
            ]}
          />
        </div>

        <div className="filter-group-lbl">Categoría</div>
        <div className="chips">
          <button
            type="button"
            className={`chip ${catFilter === 'all' ? 'active' : ''}`}
            onClick={() => setCatFilter('all')}
          >
            Todas
          </button>
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`chip ${catFilter === c.id ? 'active' : ''}`}
              onClick={() => setCatFilter(c.id)}
            >
              <span>{c.icon}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        <div className="filter-group-lbl">Método de pago</div>
        <div className="chips">
          <button
            type="button"
            className={`chip ${methodFilter === 'all' ? 'active' : ''}`}
            onClick={() => setMethodFilter('all')}
          >
            Todos
          </button>
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${methodFilter === m.id ? 'active' : ''}`}
              onClick={() => setMethodFilter(m.id)}
            >
              <span>{m.icon}</span>
              <span>{m.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {grouped.length === 0 ? (
          <div className="empty">
            <div className="empty-text">
              {hasFilters
                ? 'Ningún movimiento coincide con los filtros actuales.'
                : 'No hay movimientos en este mes.'}
            </div>
            {hasFilters && (
              <button
                type="button"
                className="btn secondary inline"
                style={{ marginTop: 12 }}
                onClick={() => {
                  setTypeFilter('all');
                  setCatFilter('all');
                  setMethodFilter('all');
                  setQuery('');
                }}
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="mov-list">
            {grouped.map(([date, items]) => {
              const dayTotal = round2(
                items.reduce(
                  (a, b) => a + (isRealFlow(b) ? (b.type === 'in' ? 1 : -1) * numVal(b.amount) : 0),
                  0
                )
              );
              return (
                <div key={date}>
                  <div className="mov-day">
                    <span>{fdLong(date)}</span>
                    <span className="dt">
                      <AmountDisplay value={dayTotal} signed showPlus />
                    </span>
                  </div>
                  {items.map((tx) => (
                    <MovementRow key={tx.id} tx={tx} onEdit={onEditTx} onDelete={onDeleteTx} />
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
