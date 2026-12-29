import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { fmt, fmtShort } from '../../lib/format';
import { CHART_SPRING, EASE_OUT_EXPO } from '../../lib/motion';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

interface CumulativeLineProps {
  labels: string[];
  values: number[];
}

interface Point {
  x: number;
  y: number;
  value: number;
  label: string;
}

const PAD_TOP = 18;
const PAD_BOTTOM = 16;
const PAD_X = 14;
const CHART_H = 196;

/** Monotone cubic Hermite path (Fritsch-Carlson) so flat ranges never overshoot. */
function buildMonotonePath(points: Point[]): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  if (n === 2) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
  }

  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1].x - points[i].x);
    dy.push(points[i + 1].y - points[i].y);
    m.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = m[0];
  tangents[n - 1] = m[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (m[i - 1] + m[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / m[i];
      const b = tangents[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        tangents[i] = t * a * m[i];
        tangents[i + 1] = t * b * m[i];
      }
    }
  }

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const cp1x = points[i].x + h;
    const cp1y = points[i].y + tangents[i] * h;
    const cp2x = points[i + 1].x - h;
    const cp2y = points[i + 1].y - tangents[i + 1] * h;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${points[i + 1].x.toFixed(2)} ${points[i + 1].y.toFixed(2)}`;
  }
  return d;
}

export function CumulativeLine({ labels, values }: CumulativeLineProps) {
  const { resolvedTheme, privacyMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const isDark = resolvedTheme === 'dark';
  const gradId = `cl-grad-${useId().replace(/:/g, '')}`;
  const plotRef = useRef<HTMLDivElement | null>(null);
  const [plotWidth, setPlotWidth] = useState(640);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = plotRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w >= 120) setPlotWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const count = Math.min(labels.length, values.length);
  const seriesLabels = labels.slice(0, count);
  const seriesValues = values.slice(0, count);

  const { points, linePath, areaPath, yTicks, hitWidth } = useMemo(() => {
    if (count === 0) {
      return {
        points: [] as Point[],
        linePath: '',
        areaPath: '',
        yTicks: [0, 0, 0, 0],
        hitWidth: 0,
      };
    }
    const rawMin = Math.min(...seriesValues);
    const rawMax = Math.max(...seriesValues);
    let minVal = rawMin;
    let maxVal = rawMax;
    if (rawMax === rawMin) {
      if (rawMax === 0) {
        minVal = 0;
        maxVal = 100;
      } else {
        const pad = Math.max(100, Math.abs(rawMax) * 0.12);
        minVal = rawMin - pad;
        maxVal = rawMax + pad;
      }
    } else {
      const span = rawMax - rawMin;
      minVal = rawMin - span * 0.08;
      maxVal = rawMax + span * 0.08;
    }
    const range = maxVal - minVal || 1;
    const usableW = Math.max(1, plotWidth - PAD_X * 2);
    const usableH = CHART_H - PAD_TOP - PAD_BOTTOM;

    const pts: Point[] = seriesValues.map((val, idx) => {
      const x = count === 1 ? plotWidth / 2 : PAD_X + (idx / (count - 1)) * usableW;
      const y = PAD_TOP + (1 - (val - minVal) / range) * usableH;
      return { x, y, value: val, label: seriesLabels[idx] };
    });

    const lp = buildMonotonePath(pts);
    const baselineY = CHART_H - PAD_BOTTOM;
    const ap =
      pts.length > 1
        ? `${lp} L ${pts[pts.length - 1].x.toFixed(2)} ${baselineY} L ${pts[0].x.toFixed(2)} ${baselineY} Z`
        : '';
    const ticks = [maxVal, minVal + range * (2 / 3), minVal + range / 3, minVal];
    const hw = count === 1 ? plotWidth : usableW / (count - 1);

    return { points: pts, linePath: lp, areaPath: ap, yTicks: ticks, hitWidth: hw };
  }, [count, seriesLabels, seriesValues, plotWidth]);

  if (count === 0) return null;

  const activeIdx = hoveredIdx ?? pinnedIdx;
  const displayIdx = activeIdx ?? count - 1;
  const displayVal = seriesValues[displayIdx] ?? 0;
  const displayLabel = seriesLabels[displayIdx] ?? '';
  const prevVal = displayIdx > 0 ? seriesValues[displayIdx - 1] : null;
  const delta = prevVal !== null ? displayVal - prevVal : null;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;

  const lineColor = isDark ? '#34C78F' : '#0F7A56';
  const dotBg = isDark ? '#131916' : '#FFFFFF';
  const haloColor = isDark ? 'rgba(52, 199, 143, 0.24)' : 'rgba(15, 122, 86, 0.18)';

  const handleTogglePin = (idx: number) => {
    setPinnedIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <div
      className="cl-chart"
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHoveredIdx(null);
      }}
    >
      <div className="cl-detail" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`cl-${displayIdx}-${activeIdx !== null ? 'a' : 'd'}`}
            className="cl-detail-row"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: EASE_OUT_EXPO }}
          >
            <div className="cl-detail-main">
              <span className="cl-detail-period">{displayLabel}</span>
              <strong className={`cl-detail-val num ${privacyMode ? 'amt-masked' : ''}`}>
                {privacyMode ? 'S/ ••••' : `S/ ${fmt(displayVal)}`}
              </strong>
              {delta !== null && (
                <span
                  className={`cl-detail-delta num ${delta >= 0 ? 'pos' : 'neg'} ${privacyMode ? 'amt-masked' : ''}`}
                >
                  {privacyMode
                    ? '••••'
                    : `${delta >= 0 ? '+' : '−'}S/ ${fmt(Math.abs(delta))} vs mes ant.`}
                </span>
              )}
            </div>
            <span className="cf-hint">
              {pinnedIdx !== null ? 'Toca de nuevo para soltar' : 'Toca un punto para fijar'}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="cl-body">
        <div className="cl-y-axis" aria-hidden="true">
          {yTicks.map((tick, idx) => (
            <span key={idx} className={`cl-y-tick num ${privacyMode ? 'amt-masked' : ''}`}>
              {privacyMode ? '••••' : `S/ ${fmtShort(tick)}`}
            </span>
          ))}
        </div>

        <div className="cl-plot-col">
          <div className="cl-plot" ref={plotRef}>
            <svg
              className="cl-svg"
              viewBox={`0 0 ${plotWidth} ${CHART_H}`}
              width={plotWidth}
              height={CHART_H}
              role="img"
              aria-label="Evolución del saldo acumulado histórico en 12 meses"
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={lineColor} stopOpacity={isDark ? 0.28 : 0.2} />
                  <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
                </linearGradient>
              </defs>

              {yTicks.map((_, idx) => {
                const y = PAD_TOP + (idx / (yTicks.length - 1)) * (CHART_H - PAD_TOP - PAD_BOTTOM);
                return (
                  <line
                    key={idx}
                    x1={0}
                    x2={plotWidth}
                    y1={y}
                    y2={y}
                    stroke="var(--line)"
                    strokeWidth={1}
                  />
                );
              })}

              {areaPath && (
                <motion.path
                  d={areaPath}
                  fill={`url(#${gradId})`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: EASE_OUT_EXPO }}
                />
              )}

              {linePath && (
                <motion.path
                  d={linePath}
                  fill="none"
                  stroke={lineColor}
                  strokeWidth={2.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: EASE_OUT_EXPO }}
                />
              )}

              {activePoint && (
                <motion.line
                  x1={activePoint.x}
                  x2={activePoint.x}
                  y1={PAD_TOP}
                  y2={CHART_H - PAD_BOTTOM}
                  stroke={lineColor}
                  strokeOpacity={0.38}
                  strokeDasharray="3 4"
                  strokeWidth={1.25}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.14 }}
                />
              )}

              {points.map((pt, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <g key={`${pt.label}-${idx}`}>
                    {isActive && (
                      <motion.circle
                        cx={pt.x}
                        cy={pt.y}
                        r={13}
                        fill={haloColor}
                        initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
                        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                      />
                    )}
                    <motion.circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 3.25}
                      fill={isActive ? dotBg : lineColor}
                      stroke={lineColor}
                      strokeWidth={isActive ? 2.5 : 0}
                      animate={{
                        scale: isActive ? 1.15 : activeIdx !== null ? 0.85 : 1,
                        opacity: activeIdx !== null && !isActive ? 0.5 : 1,
                      }}
                      transition={prefersReducedMotion ? { duration: 0 } : CHART_SPRING}
                      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                    />
                  </g>
                );
              })}

              {points.map((pt, idx) => {
                const xStart =
                  count === 1
                    ? 0
                    : idx === 0
                      ? 0
                      : pt.x - hitWidth / 2;
                const width =
                  count === 1
                    ? plotWidth
                    : idx === 0
                      ? Math.max(0, pt.x + hitWidth / 2)
                      : idx === count - 1
                        ? Math.max(0, plotWidth - xStart)
                        : hitWidth;
                return (
                  <rect
                    key={`hit-${pt.label}-${idx}`}
                    x={xStart}
                    y={0}
                    width={width}
                    height={CHART_H}
                    fill="transparent"
                    className="cl-hit"
                    role="button"
                    tabIndex={0}
                    aria-label={`${pt.label}: ${privacyMode ? 'oculto' : `S/ ${fmt(pt.value)}`}`}
                    aria-pressed={pinnedIdx === idx}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setHoveredIdx(idx);
                    }}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    onClick={() => handleTogglePin(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTogglePin(idx);
                      }
                    }}
                  />
                );
              })}
            </svg>
          </div>

          <div
            className="cl-labels"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {seriesLabels.map((lbl, idx) => {
              const isActive = activeIdx === idx;
              const isAlt = count > 8 && idx % 2 === 1 && !isActive;
              return (
                <button
                  key={`lbl-${lbl}-${idx}`}
                  type="button"
                  className={`cl-lbl-btn num${isActive ? ' is-active' : ''}${isAlt ? ' is-alt' : ''}`}
                  aria-label={`Ver ${lbl}`}
                  aria-pressed={pinnedIdx === idx}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setHoveredIdx(idx);
                  }}
                  onClick={() => handleTogglePin(idx)}
                >
                  {lbl.replace(/\s+\d{2}$/, '')}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
