import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cubicBezier, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT_EXPO } from '../../lib/motion';

interface WaveRevealProps {
  children: ReactNode;
  theme: 'light' | 'dark';
}

interface Point {
  x: number;
  y: number;
}

interface WaveFramePaths {
  mainClip: string;
  mainStroke: string;
  crestFill: string;
  leadFill: string;
  leadStroke: string;
}

const HOLD_MS = 100;
const DESKTOP_SWEEP_MS = 1400; // Total ~1.50s
const MOBILE_SWEEP_MS = 1050; // Total ~1.15s
const SEGMENTS = 7;

const WAVE_EASE = cubicBezier(0.42, 0, 0.58, 1);

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(max-width: 768px)').matches;
}

function pointsToSmoothCurve(pts: Point[]): string {
  if (pts.length === 0) return '';
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

function buildDesktopFrame(eased: number, phase: number): WaveFramePaths {
  const height = 900;
  const width = 1440;
  const mainBaseX = 84 + eased * (1630 - 84);
  const bell = Math.sin(Math.PI * eased);
  const surge = 0.55 + 0.65 * bell;
  const leadGap = 54 + 34 * bell;

  const mainPts: Point[] = [];
  const crestPts: Point[] = [];
  const leadPts: Point[] = [];

  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS;
    const y = u * height;
    const belly = Math.sin(u * Math.PI) * bell;

    const mainWave =
      (Math.sin(u * 2.15 * Math.PI - phase * 1.15) * 44 +
        Math.cos(u * 3.8 * Math.PI + phase * 1.65) * 18) *
      surge;
    mainPts.push({ x: mainBaseX + mainWave + belly * 56, y });

    const crestWave =
      (Math.sin(u * 2.05 * Math.PI - (phase - 0.5) * 1.05) * 38 +
        Math.cos(u * 3.5 * Math.PI + (phase - 0.35) * 1.45) * 15) *
      surge;
    crestPts.push({ x: mainBaseX + 46 + crestWave + belly * 44, y });

    const leadWave =
      (Math.sin(u * 2.35 * Math.PI - (phase + 0.95) * 1.25) * 50 +
        Math.cos(u * 4.1 * Math.PI + (phase + 0.6) * 1.85) * 20) *
      surge;
    leadPts.push({ x: mainBaseX - leadGap + leadWave + belly * 68, y });
  }

  const mainStroke = pointsToSmoothCurve(mainPts);
  const crestStroke = pointsToSmoothCurve(crestPts);
  const leadStroke = pointsToSmoothCurve(leadPts);

  return {
    mainClip: `${mainStroke} L${width},${height} L${width},0 Z`,
    mainStroke,
    crestFill: `${crestStroke} L${width},${height} L${width},0 Z`,
    leadFill: `${leadStroke} L${width},${height} L${width},0 Z`,
    leadStroke,
  };
}

function buildMobileFrame(eased: number, phase: number): WaveFramePaths {
  const width = 400;
  const mainBaseY = 816 - eased * (816 + 145);
  const bell = Math.sin(Math.PI * eased);
  const surge = 0.55 + 0.65 * bell;
  const leadGap = 36 + 24 * bell;

  const mainPts: Point[] = [];
  const crestPts: Point[] = [];
  const leadPts: Point[] = [];

  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS;
    const x = u * width;
    const belly = Math.sin(u * Math.PI) * bell;

    const mainWave =
      (Math.sin(u * 2.15 * Math.PI - phase * 1.15) * 28 +
        Math.cos(u * 3.8 * Math.PI + phase * 1.65) * 12) *
      surge;
    mainPts.push({ x, y: mainBaseY + mainWave - belly * 34 });

    const crestWave =
      (Math.sin(u * 2.05 * Math.PI - (phase - 0.5) * 1.05) * 24 +
        Math.cos(u * 3.5 * Math.PI + (phase - 0.35) * 1.45) * 10) *
      surge;
    crestPts.push({ x, y: mainBaseY - 32 + crestWave - belly * 26 });

    const leadWave =
      (Math.sin(u * 2.35 * Math.PI - (phase + 0.95) * 1.25) * 32 +
        Math.cos(u * 4.1 * Math.PI + (phase + 0.6) * 1.85) * 13) *
      surge;
    leadPts.push({ x, y: mainBaseY + leadGap + leadWave - belly * 42 });
  }

  const mainStroke = pointsToSmoothCurve(mainPts);
  const crestStroke = pointsToSmoothCurve(crestPts);
  const leadStroke = pointsToSmoothCurve(leadPts);

  return {
    mainClip: `${mainStroke} L${width},0 L0,0 Z`,
    mainStroke,
    crestFill: `${crestStroke} L${width},0 L0,0 Z`,
    leadFill: `${leadStroke} L${width},0 L0,0 Z`,
    leadStroke,
  };
}

function buildWaveFrame(isMobile: boolean, elapsedMs: number, sweepMs: number): {
  paths: WaveFramePaths;
  opacity: number;
} {
  const sweepT = clamp((elapsedMs - HOLD_MS) / sweepMs, 0, 1);
  const eased = WAVE_EASE(sweepT);
  const phase = (elapsedMs / 1000) * (isMobile ? 4.8 : 4.2);
  const paths = isMobile ? buildMobileFrame(eased, phase) : buildDesktopFrame(eased, phase);
  const opacity = eased > 0.88 ? clamp((1 - eased) / 0.12, 0, 1) : 1;
  return { paths, opacity };
}

export function WaveReveal({ children, theme }: WaveRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMobile] = useState(detectMobileViewport);
  const [done, setDone] = useState(false);

  const curtainRef = useRef<HTMLDivElement | null>(null);
  const clipPathRef = useRef<SVGPathElement | null>(null);
  const crestPathRef = useRef<SVGPathElement | null>(null);
  const leadFillRef = useRef<SVGPathElement | null>(null);
  const leadStrokeRef = useRef<SVGPathElement | null>(null);
  const glowPathRef = useRef<SVGPathElement | null>(null);
  const mainStrokeRef = useRef<SVGPathElement | null>(null);

  const rawId = useId();
  const clipId = `wave-reveal-${rawId.replace(/[:]/g, '')}`;

  const sweepMs = isMobile ? MOBILE_SWEEP_MS : DESKTOP_SWEEP_MS;
  const totalMs = HOLD_MS + sweepMs;
  const showCurtain = !prefersReducedMotion && !done;
  const isDark = theme === 'dark';

  const baseFill = isDark ? '#0C100E' : '#F4F5F2';
  const crestFill = isDark ? '#131916' : '#E7EFEA';
  const accentStroke = isDark ? '#22B57D' : '#0F7A56';
  const accentGlow = isDark ? 'rgba(100, 207, 166, 0.34)' : 'rgba(15, 122, 86, 0.24)';
  const leadStopStart = isDark ? 'rgba(34, 181, 125, 0.26)' : 'rgba(34, 181, 125, 0.22)';
  const leadStopEnd = isDark ? 'rgba(34, 181, 125, 0.14)' : 'rgba(34, 181, 125, 0.10)';
  const leadLineColor = isDark ? 'rgba(34, 181, 125, 0.48)' : 'rgba(34, 181, 125, 0.42)';
  const gridStroke = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(20, 29, 24, 0.05)';

  // Compute frame 0 synchronously for zero-flicker initial paint
  const initialFrame = buildWaveFrame(isMobile, 0, sweepMs).paths;

  useEffect(() => {
    if (prefersReducedMotion || done) return;

    let rafId = 0;
    let finished = false;
    const startTs = performance.now();

    const finish = () => {
      if (finished) return;
      finished = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      setDone(true);
    };

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - startTs);
      const { paths, opacity } = buildWaveFrame(isMobile, elapsed, sweepMs);

      clipPathRef.current?.setAttribute('d', paths.mainClip);
      crestPathRef.current?.setAttribute('d', paths.crestFill);
      leadFillRef.current?.setAttribute('d', paths.leadFill);
      leadStrokeRef.current?.setAttribute('d', paths.leadStroke);
      glowPathRef.current?.setAttribute('d', paths.mainStroke);
      mainStrokeRef.current?.setAttribute('d', paths.mainStroke);

      if (curtainRef.current) {
        curtainRef.current.style.opacity = opacity.toFixed(3);
      }

      if (elapsed >= totalMs) {
        finish();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    const fallbackTimer = window.setTimeout(finish, totalMs + 220);

    return () => {
      finished = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackTimer);
    };
  }, [prefersReducedMotion, done, isMobile, sweepMs, totalMs]);

  if (prefersReducedMotion) {
    return <>{children}</>;
  }

  return (
    <>
      <motion.div
        className="wave-reveal-content"
        initial={{ opacity: 0.9, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: isMobile ? 0.85 : 1.05,
          delay: HOLD_MS / 1000,
          ease: EASE_OUT_EXPO,
        }}
      >
        {children}
      </motion.div>

      {showCurtain && (
        <div
          ref={curtainRef}
          className="wave-reveal-curtain"
          aria-hidden="true"
        >
          <svg
            className="wave-reveal-svg"
            viewBox={isMobile ? '0 0 400 900' : '0 0 1440 900'}
            preserveAspectRatio="none"
          >
            <defs>
              <clipPath id={clipId}>
                <path ref={clipPathRef} d={initialFrame.mainClip} />
              </clipPath>
              <pattern
                id={`${clipId}-grid`}
                width={isMobile ? 32 : 36}
                height={isMobile ? 32 : 36}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={isMobile ? 'M 32 0 L 0 0 0 32' : 'M 36 0 L 0 0 0 36'}
                  fill="none"
                  stroke={gridStroke}
                  strokeWidth="1"
                />
              </pattern>
              <linearGradient
                id={`${clipId}-lead`}
                x1="0"
                y1={isMobile ? '1' : '0'}
                x2={isMobile ? '0' : '1'}
                y2="0"
              >
                <stop offset="0%" stopColor={leadStopStart} />
                <stop offset="100%" stopColor={leadStopEnd} />
              </linearGradient>
            </defs>

            {/* Secondary translucent emerald liquid layer slightly ahead of the main crest */}
            <path
              ref={leadFillRef}
              d={initialFrame.leadFill}
              fill={`url(#${clipId}-lead)`}
            />
            <path
              ref={leadStrokeRef}
              d={initialFrame.leadStroke}
              fill="none"
              stroke={leadLineColor}
              strokeWidth="1.6"
              vectorEffect="non-scaling-stroke"
            />

            {/* Primary liquid curtain */}
            <g clipPath={`url(#${clipId})`}>
              <rect
                width={isMobile ? 400 : 1440}
                height={900}
                fill={baseFill}
              />
              <rect
                width={isMobile ? 400 : 1440}
                height={900}
                fill={`url(#${clipId}-grid)`}
              />
              <path
                ref={crestPathRef}
                d={initialFrame.crestFill}
                fill={crestFill}
                opacity={isMobile ? 0.72 : 0.82}
              />
            </g>

            {/* Luminous main crest edge */}
            <path
              ref={glowPathRef}
              d={initialFrame.mainStroke}
              fill="none"
              stroke={accentGlow}
              strokeWidth={isMobile ? 12 : 16}
              vectorEffect="non-scaling-stroke"
            />
            <path
              ref={mainStrokeRef}
              d={initialFrame.mainStroke}
              fill="none"
              stroke={accentStroke}
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      )}
    </>
  );
}
