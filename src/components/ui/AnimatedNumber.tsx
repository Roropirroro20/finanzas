import { useCountUp } from '../../hooks/useCountUp';
import { AmountDisplay } from './AmountDisplay';

interface AnimatedNumberProps {
  value: number;
  currency?: 'PEN' | 'USD';
  signed?: boolean;
  showPlus?: boolean;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  currency = 'PEN',
  signed = false,
  showPlus = false,
  durationMs = 300,
  className = '',
}: AnimatedNumberProps) {
  const animated = useCountUp(value, durationMs);
  return (
    <AmountDisplay
      value={animated}
      currency={currency}
      signed={signed}
      showPlus={showPlus}
      className={className}
    />
  );
}
