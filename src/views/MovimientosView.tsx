import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Inbox, Search, SlidersHorizontal, X } from 'lucide-react';
import { ALL_CATS, CATEGORIES_IN, CATEGORIES_OUT, getCat, getMethod, METHODS } from '../lib/constants';
import { getMonthTx, isRealFlow } from '../lib/calculations';
import { fdLong } from '../lib/dates';
import { numVal, round2 } from '../lib/format';
import {
  ACCORDION_SPRING,
  ACCORDION_VARIANTS,
  PILL_LAYOUT,
  TAP_PRIMARY,
} from '../lib/motion';
import { AmountDisplay } from '../components/ui/AmountDisplay';
import { EmptyState } from '../components/ui/EmptyState';
import { MovementRow } from '../components/ui/MovementRow';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import type { Transaction } from '../types/finance';

type TypeFilter = 'all' | 'in' | 'out';

interface MovimientosViewProps {
  transactions: Transaction[];
  monthDate: Date;
  initialCategory?: string;
  onConsumeInitialCategory: () => void;
  onOpenNewMov: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export function MovimientosView({
  transactions,
  monthDate,
  initialCategory,
  onConsumeInitialCategory,
  onOpenNewMov,
  onEditTx,
  onDeleteTx,
}: MovimientosViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialCategory) {
      setTypeFilter('out');
      setCatFilter(initialCategory);
      setMethodFilter('all');
      setFiltersOpen(true);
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

  const chipFilterCount = (catFilter !== 'all' ? 1 : 0) + (methodFilter !== 'all' ? 1 : 0);
  const hasFilters = typeFilter !== 'all' || chipFilterCount > 0 || query.trim() !== '';

  const clearAllFilters = () => {
    setTypeFilter('all');
    setCatFilter('all');
    setMethodFilter('all');
    setQuery('');
  };

  const toggleDay = (date: string) => {
    setCollapsedDays((prev) => ({ ...prev, [date]: !prev[date] }));
  };

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-eyebrow">Historial del mes</div>
          <h1 className="view-title">Movimientos</h1>
        </div>
        <div className="subtotal-pill">
          <span className="num">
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
              aria-label="Buscar movimientos"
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

          <div className="filter-bar-actions">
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
            <motion.button
              type="button"
              className={`filter-toggle-btn ${filtersOpen || chipFilterCount > 0 ? 'active' : ''}`}
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((o) => !o)}
              whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
            >
              <SlidersHorizontal size={14} strokeWidth={2} />
              <span>Filtros</span>
              {chipFilterCount > 0 && <span className="filter-badge">{chipFilterCount}</span>}
            </motion.button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div
              key="mov-filters-panel"
              className="filter-panel"
              variants={ACCORDION_VARIANTS}
              initial={prefersReducedMotion ? { opacity: 1 } : 'collapsed'}
              animate={prefersReducedMotion ? { opacity: 1 } : 'expanded'}
              exit={prefersReducedMotion ? { opacity: 0 } : 'collapsed'}
              transition={prefersReducedMotion ? { duration: 0 } : ACCORDION_SPRING}
            >
              <div className="filter-group-lbl">Categoría</div>
              <div className="chips">
                <button
                  type="button"
                  className={`chip ${catFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setCatFilter('all')}
                >
                  {catFilter === 'all' && (
                    <motion.span
                      layoutId="mov-cat-pill"
                      className="chip-active-bg"
                      transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                    />
                  )}
                  <span className="chip-lbl">Todas</span>
                </button>
                {cats.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${catFilter === c.id ? 'active' : ''}`}
                    onClick={() => setCatFilter(c.id)}
                  >
                    {catFilter === c.id && (
                      <motion.span
                        layoutId="mov-cat-pill"
                        className="chip-active-bg"
                        transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                      />
                    )}
                    <span className="chip-lbl">{c.icon}</span>
                    <span className="chip-lbl">{c.name}</span>
                  </button>
                ))}
              </div>

              <div className="filter-group-lbl" style={{ marginTop: 2 }}>Método de pago</div>
              <div className="chips">
                <button
                  type="button"
                  className={`chip ${methodFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setMethodFilter('all')}
                >
                  {methodFilter === 'all' && (
                    <motion.span
                      layoutId="mov-method-pill"
                      className="chip-active-bg"
                      transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                    />
                  )}
                  <span className="chip-lbl">Todos</span>
                </button>
                {METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`chip ${methodFilter === m.id ? 'active' : ''}`}
                    onClick={() => setMethodFilter(m.id)}
                  >
                    {methodFilter === m.id && (
                      <motion.span
                        layoutId="mov-method-pill"
                        className="chip-active-bg"
                        transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                      />
                    )}
                    <span className="chip-lbl">{m.icon}</span>
                    <span className="chip-lbl">{m.name}</span>
                  </button>
                ))}
              </div>

              {hasFilters && (
                <div>
                  <button type="button" className="btn ghost inline" onClick={clearAllFilters}>
                    Limpiar filtros
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="card">
        {grouped.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="Sin coincidencias"
              description="Ningún movimiento coincide con la búsqueda o los filtros activos."
              actionLabel="Limpiar filtros"
              onAction={clearAllFilters}
            />
          ) : (
            <EmptyState
              icon={Inbox}
              title="Sin movimientos este mes"
              description="Anota tu primer ingreso, egreso o compra en cuotas para comenzar el registro."
              actionLabel="+ Nuevo movimiento"
              actionVariant="green"
              onAction={onOpenNewMov}
            />
          )
        ) : (
          <div className="mov-list">
            {grouped.map(([date, items]) => {
              const dayTotal = round2(
                items.reduce(
                  (a, b) => a + (isRealFlow(b) ? (b.type === 'in' ? 1 : -1) * numVal(b.amount) : 0),
                  0
                )
              );
              const isCollapsed = Boolean(collapsedDays[date]);
              return (
                <div key={date} className="mov-day-group">
                  <button
                    type="button"
                    className="mov-day mov-day-btn"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleDay(date)}
                  >
                    <span className="mov-day-left">
                      <ChevronDown
                        size={14}
                        strokeWidth={2}
                        className={`mov-day-chevron ${isCollapsed ? 'collapsed' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="num">{fdLong(date)}</span>
                      <span className="mov-day-count num">{items.length}</span>
                    </span>
                    <span className="dt">
                      <AmountDisplay value={dayTotal} signed showPlus />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        key={`${date}-rows`}
                        className="mov-day-rows"
                        variants={ACCORDION_VARIANTS}
                        initial={prefersReducedMotion ? { opacity: 1 } : 'collapsed'}
                        animate={prefersReducedMotion ? { opacity: 1 } : 'expanded'}
                        exit={prefersReducedMotion ? { opacity: 0 } : 'collapsed'}
                        transition={prefersReducedMotion ? { duration: 0 } : ACCORDION_SPRING}
                      >
                        {items.map((tx) => (
                          <MovementRow key={tx.id} tx={tx} onEdit={onEditTx} onDelete={onDeleteTx} />
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
