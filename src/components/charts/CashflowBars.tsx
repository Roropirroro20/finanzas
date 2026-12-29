import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { fmt, fmtShort } from '../../lib/format';
import { CHART_SPRING, EASE_OUT_EXPO, PILL_LAYOUT } from '../../lib/motion';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

interface CashflowBarsProps {
  labels: string[];
  incomes: number[];
  expenses: number[];
  wide?: boolean;
}

export function CashflowBars({ labels, incomes, expenses, wide = false }: CashflowBarsProps) {
  const { privacyMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const layoutScope = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const count = labels.length;
  if (count === 0) return null;

  const activeIdx = hoveredIdx ?? pinnedIdx;
  const maxVal = Math.max(1, ...incomes, ...expenses);
  const yTicks = [maxVal, maxVal * (2 / 3), maxVal / 3, 0];

  const activeLabel = activeIdx !== null ? labels[activeIdx] : null;
  const activeIn = activeIdx !== null ? incomes[activeIdx] ?? 0 : 0;
  const activeOut = activeIdx !== null ? expenses[activeIdx] ?? 0 : 0;
  const activeNet = activeIn - activeOut;

  const handleTogglePin = (idx: number) => {
    setPinnedIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <div
      className={`cf-chart ${wide ? 'cashflow-wide' : ''}`}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHoveredIdx(null);
      }}
    >
      <div className="cf-detail" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {activeIdx !== null && activeLabel !== null ? (
            <motion.div
              key={`active-${activeIdx}`}
              className="cf-detail-row"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: EASE_OUT_EXPO }}
            >
              <span className="cf-detail-month">{activeLabel}</span>
              <span className="cf-detail-item">
                <span className="cf-dot in" />
                <span className="cf-k">Ing:</span>
                <strong className={`num pos ${privacyMode ? 'amt-masked' : ''}`}>
                  {privacyMode ? 'S/ ••••' : `S/ ${fmt(activeIn)}`}
                </strong>
              </span>
              <span className="cf-detail-item">
                <span className="cf-dot out" />
                <span className="cf-k">Egr:</span>
                <strong className={`num neg ${privacyMode ? 'amt-masked' : ''}`}>
                  {privacyMode ? 'S/ ••••' : `S/ ${fmt(activeOut)}`}
                </strong>
              </span>
              <span className="cf-detail-item">
                <span className="cf-k">Neto:</span>
                <strong
                  className={`num ${activeNet >= 0 ? 'pos' : 'neg'} ${privacyMode ? 'amt-masked' : ''}`}
                >
                  {privacyMode
                    ? 'S/ ••••'
                    : `${activeNet >= 0 ? '+' : '−'}S/ ${fmt(Math.abs(activeNet))}`}
                </strong>
              </span>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              className="cf-detail-row cf-detail-idle"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: EASE_OUT_EXPO }}
            >
              <span className="cf-legend-group">
                <span className="cf-detail-item">
                  <span className="cf-dot in" />
                  <span className="cf-k">Ingresos</span>
                </span>
                <span className="cf-detail-item">
                  <span className="cf-dot out" />
                  <span className="cf-k">Egresos</span>
                </span>
              </span>
              <span className="cf-hint">Toca un mes para ver detalle</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="cf-body">
        <div className="cf-y-axis" aria-hidden="true">
          {yTicks.map((tick, idx) => (
            <span key={idx} className={`cf-y-tick num ${privacyMode ? 'amt-masked' : ''}`}>
              {privacyMode ? '••••' : `S/ ${fmtShort(tick)}`}
            </span>
          ))}
        </div>

        <div className="cf-plot">
          <div className="cf-gridlines" aria-hidden="true">
            {yTicks.map((_, idx) => (
              <div key={idx} className="cf-gridline" />
            ))}
          </div>

          <div
            className="cf-grid"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {labels.map((label, idx) => {
              const inc = Math.max(0, incomes[idx] ?? 0);
              const exp = Math.max(0, expenses[idx] ?? 0);
              const incPct = inc > 0 ? Math.max(4, (inc / maxVal) * 100) : 0;
              const expPct = exp > 0 ? Math.max(4, (exp / maxVal) * 100) : 0;
              const isActive = activeIdx === idx;
              const isDimmed = activeIdx !== null && !isActive;

              return (
                <motion.button
                  key={`${label}-${idx}`}
                  type="button"
                  className={`cf-col${isActive ? ' is-active' : ''}`}
                  aria-label={`${label}: ingresos ${privacyMode ? 'oculto' : `S/ ${fmt(inc)}`}, egresos ${privacyMode ? 'oculto' : `S/ ${fmt(exp)}`}`}
                  aria-pressed={pinnedIdx === idx}
                  animate={{ opacity: isDimmed ? 0.38 : 1 }}
                  transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setHoveredIdx(idx);
                  }}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  onClick={() => handleTogglePin(idx)}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`cf-active-col-${layoutScope}`}
                      className="cf-col-active-bg"
                      transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                      aria-hidden="true"
                    />
                  )}
                  <motion.span
                    className="cf-bars-pair"
                    style={{ transformOrigin: 'bottom center' }}
                    animate={{ scale: isActive ? 1.05 : 1 }}
                    transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
                  >
                    <motion.span
                      className="cf-bar in"
                      initial={prefersReducedMotion ? { height: `${incPct}%` } : { height: '0%' }}
                      animate={{ height: `${incPct}%` }}
                      transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
                    />
                    <motion.span
                      className="cf-bar out"
                      initial={prefersReducedMotion ? { height: `${expPct}%` } : { height: '0%' }}
                      animate={{ height: `${expPct}%` }}
                      transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
                    />
                  </motion.span>
                  <span className="cf-lbl">{label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
