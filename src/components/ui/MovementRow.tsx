import { Trash2 } from 'lucide-react';
import { getCat, getMethod } from '../../lib/constants';
import { fdShort } from '../../lib/dates';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { AmountDisplay } from './AmountDisplay';
import type { Transaction } from '../../types/finance';

interface MovementRowProps {
  tx: Transaction;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export function MovementRow({ tx, onEdit, onDelete }: MovementRowProps) {
  const { fmtCurrency } = useAppPreferences();

  if (tx.isCardPayment) {
    const m = getMethod(tx.method);
    return (
      <div className="mov-row" onClick={() => onEdit(tx)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onEdit(tx); }}>
        <div className="cat-icon" style={{ background: 'var(--indigo-soft)' }}>💳</div>
        <div className="mov-info">
          <div className="mov-desc">{tx.description || 'Pago de tarjeta de crédito'}</div>
          <div className="mov-meta">
            <span>Tarjeta · {fdShort(tx.date)}</span>
            {tx.method && <span className="tag">{m.icon} {m.name}</span>}
            <span className="tag cardpay">pago TC</span>
          </div>
        </div>
        <div className="mov-amt cardpay">
          <AmountDisplay value={tx.amount} />
        </div>
        <button
          type="button"
          className="row-del"
          aria-label="Eliminar movimiento"
          title="Eliminar"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(tx);
          }}
        >
          <Trash2 size={14} strokeWidth={1.85} />
        </button>
      </div>
    );
  }

  const cat = getCat(tx.category);
  const method = getMethod(tx.method);

  return (
    <div className="mov-row" onClick={() => onEdit(tx)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onEdit(tx); }}>
      <div className="cat-icon" style={{ background: `${cat.color}1e` }}>{cat.icon}</div>
      <div className="mov-info">
        <div className="mov-desc">{tx.description || cat.name}</div>
        <div className="mov-meta">
          <span>{cat.name} · {fdShort(tx.date)}</span>
          {tx.method && <span className="tag">{method.icon} {method.name}</span>}
          {tx.fixedId && <span className="tag fixed">fijo</span>}
          {tx.debtId && <span className="tag debt">deuda</span>}
          {tx.currency === 'USD' && tx.origAmount && (
            <span className="tag usd num">{fmtCurrency(tx.origAmount, 'USD')}</span>
          )}
        </div>
      </div>
      <div className={`mov-amt ${tx.type === 'in' ? 'in' : ''}`}>
        <AmountDisplay value={tx.type === 'in' ? tx.amount : -tx.amount} signed showPlus />
      </div>
      <button
        type="button"
        className="row-del"
        aria-label="Eliminar movimiento"
        title="Eliminar"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(tx);
        }}
      >
        <Trash2 size={14} strokeWidth={1.85} />
      </button>
    </div>
  );
}
