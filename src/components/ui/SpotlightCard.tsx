import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react';

interface SpotlightCardProps {
  as?: 'section' | 'div';
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
  'data-tour'?: string;
  children: ReactNode;
}

export function SpotlightCard({
  as = 'div',
  className = '',
  style,
  'aria-label': ariaLabel,
  'data-tour': dataTour,
  children,
}: SpotlightCardProps) {
  const ref = useRef<HTMLElement | null>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !window.matchMedia('(hover: hover) and (pointer: fine)').matches)
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  const Tag = as;
  return (
    <Tag
      ref={ref as React.RefObject<HTMLDivElement & HTMLElement>}
      className={`spotlight-card ${className}`.trim()}
      style={style}
      aria-label={ariaLabel}
      data-tour={dataTour}
      onMouseMove={handleMouseMove}
    >
      {children}
    </Tag>
  );
}
