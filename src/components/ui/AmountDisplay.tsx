import { splitCurrency } from '../../lib/format';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

interface AmountDisplayProps {
  value: number;
  currency?: 'PEN' | 'USD';
  signed?: boolean;
  showPlus?: boolean;
  className?: string;
}

export function AmountDisplay({
  value,
  currency = 'PEN',
  signed = false,
  showPlus = false,
  className = '',
}: AmountDisplayProps) {
  const { privacyMode } = useAppPreferences();
  const sym = currency === 'USD' ? '$' : 'S/';

  if (privacyMode) {
    return (
      <span
        className={`amt-inline num amt-masked ${className}`.trim()}
        aria-label="Monto oculto por modo privacidad"
      >
        <span className="amt-cur">{sym}</span>
        <span className="amt-dots">••••</span>
      </span>
    );
  }

  const { isNeg, intPart, decPart } = splitCurrency(value);
  const sign = isNeg ? '−' : signed && showPlus && value > 0 ? '+' : '';

  return (
    <span className={`amt-inline num ${className}`.trim()}>
      {sign && <span>{sign}</span>}
      <span className="amt-cur">{sym}</span>
      <span>{intPart}</span>
      <span className="amt-dec">{decPart}</span>
    </span>
  );
}
