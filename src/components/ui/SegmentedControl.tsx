import { motion } from 'framer-motion';
import { SPRING_SNAPPY } from '../../lib/motion';

export interface SegOption<T extends string> {
  value: T;
  label: string;
  tone?: 'default' | 'in' | 'out';
}

interface SegmentedControlProps<T extends string> {
  layoutId: string;
  options: SegOption<T>[];
  value: T;
  onChange: (value: T) => void;
  full?: boolean;
}

export function SegmentedControl<T extends string>({
  layoutId,
  options,
  value,
  onChange,
  full = false,
}: SegmentedControlProps<T>) {
  return (
    <div className={`seg ${full ? 'full' : ''}`} role="tablist">
      {options.map((opt) => {
        const active = opt.value === value;
        const toneCls = opt.tone === 'in' ? 'tone-in' : opt.tone === 'out' ? 'tone-out' : '';
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={`seg-btn ${active ? 'active' : ''} ${toneCls}`.trim()}
            onClick={() => onChange(opt.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="seg-pill"
                transition={SPRING_SNAPPY}
              />
            )}
            <span className="seg-lbl">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
