import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { fmt, fmtShort } from '../../lib/format';
import { CHART_SPRING, EASE_OUT_EXPO, TAP_PRIMARY } from '../../lib/motion';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import type { CategoryBreakdownItem } from '../../types/finance';

interface CategoryDonutProps {
  items: CategoryBreakdownItem[];
  total: number;
  externalActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
  onSelectCategory?: (id: string) => void;
}

const CX = 100;
const CY = 100;
const OUTER_R = 78;
const INNER_R = 54;
const MID_R = (OUTER_R + INNER_R) / 2;
const RING_WIDTH = OUTER_R - INNER_R;

function polarToCartesian(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function buildArcPath(startAngle: number, endAngle: number): string {
  const outerStart = polarToCartesian(CX, CY, OUTER_R, startAngle);
  const outerEnd = polarToCartesian(CX, CY, OUTER_R, endAngle);
  const innerEnd = polarToCartesian(CX, CY, INNER_R, endAngle);
  const innerStart = polarToCartesian(CX, CY, INNER_R, startAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
    `A ${OUTER_R} ${OUTER_R} 0 ${largeArc} 1 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
    `L ${innerEnd.x.toFixed(3)} ${innerEnd.y.toFixed(3)}`,
    `A ${INNER_R} ${INNER_R} 0 ${largeArc} 0 ${innerStart.x.toFixed(3)} ${innerStart.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

export function CategoryDonut({
  items,
  total,
  externalActiveId,
  onActiveChange,
  onSelectCategory,
}: CategoryDonutProps) {
  const { resolvedTheme, privacyMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const isDark = resolvedTheme === 'dark';
  const strokeColor = isDark ? '#131916' : '#FFFFFF';

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  if (items.length === 0) return null;

  const effectiveId = externalActiveId ?? hoveredId ?? pinnedId;
  const activeItem = effectiveId ? items.find((i) => i.categoryId === effectiveId) ?? null : null;

  const sum = items.reduce((acc, it) => acc + Math.max(0, it.amount), 0);
  const safeSum = sum > 0 ? sum : 1;

  let cursor = -Math.PI / 2;
  const slices = items.map((item) => {
    const frac = Math.max(0, item.amount) / safeSum;
    const sweep = frac * Math.PI * 2;
    const startAngle = cursor;
    const endAngle = cursor + sweep;
    cursor = endAngle;
    return {
      item,
      path: items.length === 1 ? '' : buildArcPath(startAngle, endAngle),
    };
  });

  const handleEnter = (id: string, pointerType: string) => {
    if (pointerType !== 'mouse') return;
    setHoveredId(id);
    onActiveChange?.(id);
  };

  const handleLeave = (pointerType: string) => {
    if (pointerType !== 'mouse') return;
    setHoveredId(null);
    onActiveChange?.(pinnedId);
  };

  const handleTogglePin = (id: string) => {
    const next = pinnedId === id ? null : id;
    setPinnedId(next);
    onActiveChange?.(next);
  };

  return (
    <div
      className="donut-interactive"
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') handleLeave(e.pointerType);
      }}
    >
      <div className="donut-wrap">
        <svg
          className="donut-svg"
          viewBox="0 0 200 200"
          role="img"
          aria-label="Distribución de gastos por categoría"
        >
          {items.length === 1 ? (
            <motion.circle
              cx={CX}
              cy={CY}
              r={MID_R}
              fill="none"
              stroke={items[0].color}
              strokeWidth={RING_WIDTH}
              role="button"
              tabIndex={0}
              aria-label={`${items[0].name}: ${items[0].pct}%`}
              className="donut-slice"
              style={{ transformBox: 'view-box', transformOrigin: `${CX}px ${CY}px` }}
              animate={{
                scale: effectiveId === items[0].categoryId ? 1.05 : 1,
                opacity: 1,
              }}
              transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
              onPointerEnter={(e) => handleEnter(items[0].categoryId, e.pointerType)}
              onClick={() => handleTogglePin(items[0].categoryId)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTogglePin(items[0].categoryId);
                }
              }}
            />
          ) : (
            slices.map(({ item, path }) => {
              const isActive = effectiveId === item.categoryId;
              const isDimmed = effectiveId !== null && !isActive;
              return (
                <motion.path
                  key={item.categoryId}
                  d={path}
                  fill={item.color}
                  stroke={strokeColor}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.name}: ${item.pct}%, ${privacyMode ? 'oculto' : `S/ ${fmt(item.amount)}`}`}
                  aria-pressed={pinnedId === item.categoryId}
                  className="donut-slice"
                  style={{ transformBox: 'view-box', transformOrigin: `${CX}px ${CY}px` }}
                  animate={{
                    scale: isActive ? 1.055 : 1,
                    opacity: isDimmed ? 0.34 : 1,
                  }}
                  transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
                  onPointerEnter={(e) => handleEnter(item.categoryId, e.pointerType)}
                  onFocus={() => {
                    setHoveredId(item.categoryId);
                    onActiveChange?.(item.categoryId);
                  }}
                  onBlur={() => {
                    setHoveredId(null);
                    onActiveChange?.(pinnedId);
                  }}
                  onClick={() => handleTogglePin(item.categoryId)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleTogglePin(item.categoryId);
                    }
                  }}
                />
              );
            })
          )}
        </svg>

        <div className="donut-center" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {activeItem ? (
              <motion.div
                key={activeItem.categoryId}
                className="donut-center-inner"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: EASE_OUT_EXPO }}
              >
                <div className="dc-lbl dc-cat-name" style={{ color: activeItem.color }}>
                  {activeItem.name}
                </div>
                <div className={`dc-val num ${privacyMode ? 'amt-masked' : ''}`}>
                  {privacyMode ? 'S/ ••••' : `S/ ${fmtShort(activeItem.amount)}`}
                </div>
                <div className="dc-pct num">{activeItem.pct}% del total</div>
              </motion.div>
            ) : (
              <motion.div
                key="total"
                className="donut-center-inner"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: EASE_OUT_EXPO }}
              >
                <div className="dc-lbl">Egresos</div>
                <div className={`dc-val num ${privacyMode ? 'amt-masked' : ''}`}>
                  {privacyMode ? 'S/ ••••' : `S/ ${fmtShort(total)}`}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {activeItem && onSelectCategory && (
          <motion.button
            key={`pill-${activeItem.categoryId}`}
            type="button"
            className="donut-filter-pill"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -2, scale: 0.96 }}
            transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
            whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
            onClick={() => onSelectCategory(activeItem.categoryId)}
          >
            <span className="donut-filter-dot" style={{ background: activeItem.color }} />
            <span>Filtrar {activeItem.name}</span>
            <ArrowRight size={12} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
