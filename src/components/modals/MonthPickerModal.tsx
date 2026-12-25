import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTHS } from '../../lib/constants';
import { txMonth } from '../../lib/dates';
import { ModalSheet } from '../ui/ModalSheet';
import type { Transaction } from '../../types/finance';

interface MonthPickerModalProps {
  open: boolean;
  month: Date;
  transactions: Transaction[];
  onClose: () => void;
  onSelect: (year: number, monthIdx: number) => void;
  onGoToday: () => void;
}

export function MonthPickerModal({
  open,
  month,
  transactions,
  onClose,
  onSelect,
  onGoToday,
}: MonthPickerModalProps) {
  const [year, setYear] = useState(month.getFullYear());

  useEffect(() => {
    if (open) setYear(month.getFullYear());
  }, [open, month]);

  const dataMonths = useMemo(() => new Set(transactions.map((t) => txMonth(t))), [transactions]);

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      narrow
      title="Elegir mes"
      subtitle="Salta directo a cualquier periodo"
    >
      <div className="year-nav">
        <button type="button" className="icon-btn" aria-label="Año anterior" onClick={() => setYear((y) => y - 1)}>
          <ChevronLeft size={16} />
        </button>
        <span className="year-label num">{year}</span>
        <button type="button" className="icon-btn" aria-label="Año siguiente" onClick={() => setYear((y) => y + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="month-grid">
        {MONTHS.map((name, idx) => {
          const key = `${year}-${String(idx + 1).padStart(2, '0')}`;
          const active = month.getFullYear() === year && month.getMonth() === idx;
          const hasData = dataMonths.has(key);
          return (
            <button
              key={key}
              type="button"
              className={`month-cell ${active ? 'active' : ''} ${hasData ? 'has-data' : ''}`}
              onClick={() => {
                onSelect(year, idx);
                onClose();
              }}
            >
              {name.substring(0, 3)}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn secondary"
        onClick={() => {
          onGoToday();
          onClose();
        }}
      >
        Ir al mes actual
      </button>
      <button type="button" className="btn ghost" onClick={onClose}>
        Cerrar
      </button>
    </ModalSheet>
  );
}
