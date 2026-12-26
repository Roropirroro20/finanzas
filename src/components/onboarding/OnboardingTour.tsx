import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { SPRING_MODAL } from '../../lib/motion';
import {
  computeTooltipPosition,
  type SpotlightRect,
  type TooltipPositionResult,
  type ViewportBox,
} from '../../lib/tourPlacement';
import type { ViewId } from '../../types/finance';

export interface OnboardingTourProps {
  open: boolean;
  runKey: number;
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  onComplete: () => void;
  onSkip: () => void;
}

interface TourStep {
  id: string;
  view: ViewId;
  selectors: string[];
  anchorSelector?: string;
  pad: number;
  radius: number;
  title: (isWide: boolean) => string;
  body: (isDesktopNav: boolean, isWide: boolean) => string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'month-balance',
    view: 'inicio',
    selectors: ['[data-tour="hero-balance"]', '[data-tour="month-nav"]'],
    anchorSelector: '[data-tour="hero-balance"]',
    pad: 6,
    radius: 18,
    title: () => 'Balance mensual independiente',
    body: () =>
      'Cambia de mes arriba cuando quieras. El monto principal refleja únicamente el flujo real de ese periodo (Ingresos − Egresos), sin mezclar saldos anteriores.',
  },
  {
    id: 'new-movement',
    view: 'inicio',
    selectors: ['[data-tour="new-movement-desktop"]', '[data-tour="new-movement-mobile"]'],
    pad: 6,
    radius: 14,
    title: () => 'Registra movimientos y cuotas',
    body: () =>
      'Desde aquí anotas ingresos, egresos en soles o dólares y compras en cuotas con o sin intereses. Tu cuota fija se agenda automáticamente mes a mes.',
  },
  {
    id: 'navigation',
    view: 'inicio',
    selectors: ['[data-tour="nav-desktop"]', '[data-tour="nav-mobile"]'],
    pad: 6,
    radius: 14,
    title: () => 'Tus vistas principales',
    body: (isDesktopNav) =>
      isDesktopNav
        ? 'Usa el menú lateral para filtrar tu historial en Movimientos, controlar límites en Metas, gestionar Fijos y deudas y revisar proyecciones en Análisis.'
        : 'Navega entre Inicio, Movimientos y Metas desde esta barra. Toca «Más» para entrar a Fijos y deudas, Análisis y Ajustes.',
  },
  {
    id: 'privacy',
    view: 'inicio',
    selectors: ['[data-tour="privacy-toggle"]'],
    pad: 6,
    radius: 11,
    title: () => 'Modo privacidad en un toque',
    body: () =>
      'Pulsa el ícono del ojo cuando uses la app en público para ocultar todos los montos (S/ ••••) en tarjetas, listas, gráficos y reportes.',
  },
  {
    id: 'quick-actions',
    view: 'inicio',
    selectors: ['[data-tour="cmdk-trigger"]', '[data-tour="theme-toggle"]'],
    anchorSelector: '[data-tour="cmdk-trigger"]',
    pad: 6,
    radius: 11,
    title: (isWide) => (isWide ? 'Paleta rápida (Ctrl + K) y Tema' : 'Acciones rápidas y Tema'),
    body: (_isDesktopNav, isWide) =>
      isWide
        ? 'Pulsa Ctrl + K (o ⌘K) para buscar vistas, crear movimientos o exportar al instante. Al costado puedes alternar entre modo Claro y Oscuro.'
        : 'Toca la lupa para abrir la paleta rápida: salta a cualquier sección, exporta tu mes o cambia entre modo Claro y Oscuro en segundos.',
  },
  {
    id: 'settings-guide',
    view: 'ajustes',
    selectors: ['[data-tour="user-guide"]'],
    pad: 4,
    radius: 14,
    title: () => 'Guía de uso y reportes PDF',
    body: () =>
      'En Ajustes tienes siempre la Guía de uso para repetir este recorrido cuando quieras, además de la exportación mensual a PDF A4 y CSV.',
  },
];

function isElementVisible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function isInsideFixedOrSticky(el: HTMLElement): boolean {
  let curr: HTMLElement | null = el;
  while (curr && curr !== document.body) {
    const pos = window.getComputedStyle(curr).position;
    if (pos === 'fixed' || pos === 'sticky') return true;
    curr = curr.parentElement;
  }
  return false;
}

function toCutout(rect: DOMRect, pad: number, radius: number, vp: ViewportBox): SpotlightRect {
  const x1 = Math.max(2, rect.left - pad);
  const y1 = Math.max(2, rect.top - pad);
  const x2 = Math.min(vp.w - 2, rect.right + pad);
  const y2 = Math.min(vp.h - 2, rect.bottom + pad);
  return {
    x: x1,
    y: y1,
    w: Math.max(0, x2 - x1),
    h: Math.max(0, y2 - y1),
    r: radius,
  };
}

export function OnboardingTour({
  open,
  runKey,
  activeView,
  onNavigate,
  onComplete,
  onSkip,
}: OnboardingTourProps) {
  const maskId = useId();
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const scrolledStepRef = useRef<string | null>(null);
  const prevOpenRef = useRef(false);

  const [stepIndex, setStepIndex] = useState(0);
  const [viewport, setViewport] = useState<ViewportBox>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 800 }
  );
  const [cutouts, setCutouts] = useState<SpotlightRect[]>([]);
  const [anchor, setAnchor] = useState<SpotlightRect | null>(null);
  const [tooltipSize, setTooltipSize] = useState<ViewportBox>({ w: 356, h: 210 });

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const isDesktopNav = viewport.w >= 960;
  const isWide = viewport.w >= 760;

  // Reset to step 0 when opened or relaunched via runKey
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setStepIndex(0);
      scrolledStepRef.current = null;
    }
    prevOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
      scrolledStepRef.current = null;
    }
  }, [runKey, open]);

  // Auto-navigate to the step's view if needed
  useEffect(() => {
    if (!open) return;
    if (activeView !== step.view) {
      onNavigate(step.view);
    }
  }, [open, activeView, step.view, onNavigate]);

  const measure = useCallback(
    (allowScroll: boolean) => {
      if (!open) return;
      const vp: ViewportBox = { w: window.innerWidth, h: window.innerHeight };
      setViewport(vp);

      const matchedElements: Array<{ sel: string; el: HTMLElement }> = [];
      for (const sel of step.selectors) {
        const el = document.querySelector(sel);
        if (el && isElementVisible(el)) {
          matchedElements.push({ sel, el });
        }
      }

      if (matchedElements.length === 0) {
        setCutouts([]);
        setAnchor(null);
        return;
      }

      const anchorMatch =
        (step.anchorSelector
          ? matchedElements.find((m) => m.sel === step.anchorSelector)
          : undefined) ?? matchedElements[0];

      const anchorEl = anchorMatch.el;
      const stepScrollKey = `${runKey}-${step.id}`;
      if (allowScroll && scrolledStepRef.current !== stepScrollKey) {
        scrolledStepRef.current = stepScrollKey;
        if (isInsideFixedOrSticky(anchorEl)) {
          if (step.view === 'inicio' && window.scrollY > 40) {
            window.scrollTo({ top: 0, behavior: 'auto' });
          }
        } else {
          const r = anchorEl.getBoundingClientRect();
          if (r.top < 84 || r.bottom > vp.h - 110) {
            anchorEl.scrollIntoView({
              behavior: 'auto',
              block: 'center',
            });
          }
        }
      }

      const nextCutouts = matchedElements.map(({ el }) =>
        toCutout(el.getBoundingClientRect(), step.pad, step.radius, vp)
      );
      const nextAnchor = toCutout(anchorEl.getBoundingClientRect(), step.pad, step.radius, vp);

      setCutouts(nextCutouts);
      setAnchor(nextAnchor);
    },
    [open, runKey, step]
  );

  // Measure across AnimatePresence transition settling
  useEffect(() => {
    if (!open) return;
    measure(false);
    const delays = [60, 230, 320, 460, 620];
    const timers = delays.map((ms) =>
      window.setTimeout(() => measure(activeView === step.view && ms >= 230), ms)
    );

    const onResize = () => measure(false);
    const onScroll = () => measure(false);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, true);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, stepIndex, activeView, step.view, measure]);

  // Observe real tooltip card dimensions for exact smart clamping
  useLayoutEffect(() => {
    if (!open || !cardRef.current) return;
    const el = cardRef.current;
    const updateSize = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setTooltipSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    updateSize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, stepIndex, viewport.w]);

  const handleNext = useCallback(() => {
    if (stepIndex >= TOUR_STEPS.length - 1) {
      onComplete();
      return;
    }
    setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
  }, [stepIndex, onComplete]);

  const handlePrev = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (stepIndex > 0) handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stepIndex, handleNext, handlePrev, onSkip]);

  const position: TooltipPositionResult = computeTooltipPosition({
    anchor,
    cutouts,
    tooltipSize,
    viewport,
    isDesktop: isDesktopNav,
  });

  const progressPct = ((stepIndex + 1) / TOUR_STEPS.length) * 100;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="tour-layer"
          role="dialog"
          aria-modal="true"
          aria-label={`Recorrido guiado: paso ${stepIndex + 1} de ${TOUR_STEPS.length}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: prefersReducedMotion ? 0 : 0.12 } }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
        >
          <svg
            className="tour-svg"
            width={viewport.w}
            height={viewport.h}
            viewBox={`0 0 ${viewport.w} ${viewport.h}`}
            aria-hidden="true"
          >
            <defs>
              <mask id={maskId}>
                <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="#FFFFFF" />
                {cutouts.map((c, idx) => (
                  <rect
                    key={`${step.id}-mask-${idx}`}
                    data-tour-cutout="true"
                    x={c.x}
                    y={c.y}
                    width={c.w}
                    height={c.h}
                    rx={c.r ?? 12}
                    fill="#000000"
                  />
                ))}
              </mask>
            </defs>
            <rect
              className="tour-backdrop-rect"
              x="0"
              y="0"
              width={viewport.w}
              height={viewport.h}
              mask={`url(#${maskId})`}
            />
          </svg>

          {cutouts.map((c, idx) => (
            <div
              key={`${step.id}-ring-${idx}`}
              className="tour-ring"
              style={{
                left: c.x,
                top: c.y,
                width: c.w,
                height: c.h,
                borderRadius: c.r ?? 12,
              }}
              aria-hidden="true"
            />
          ))}

          <motion.div
            ref={cardRef}
            className="tour-card"
            data-placement={position.placement}
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, scale: 0.96, left: position.x, top: position.y }
            }
            animate={{
              opacity: 1,
              scale: 1,
              left: position.x,
              top: position.y,
            }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, transition: { duration: 0.12 } }
            }
            transition={prefersReducedMotion ? { duration: 0 } : SPRING_MODAL}
          >
            <div className="tour-progress" aria-hidden="true">
              <motion.span
                className="tour-progress-fill"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={prefersReducedMotion ? { duration: 0 } : SPRING_MODAL}
              />
            </div>

            <div className="tour-head">
              <span className="tour-step-pill num">
                {stepIndex + 1} de {TOUR_STEPS.length}
              </span>
              <button
                type="button"
                className="tour-skip"
                onClick={onSkip}
                aria-label="Omitir recorrido guiado"
              >
                <span>Omitir</span>
                <X size={14} strokeWidth={2} />
              </button>
            </div>

            <h2 className="tour-title">{step.title(isWide)}</h2>
            <p className="tour-body">{step.body(isDesktopNav, isWide)}</p>

            <div className="tour-foot">
              <span className="tour-kbd-hint" aria-hidden="true">
                ← → · Esc
              </span>
              <div className="tour-actions">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    className="btn secondary inline tour-btn-sm"
                    onClick={handlePrev}
                  >
                    <ArrowLeft size={14} /> Anterior
                  </button>
                )}
                <button
                  type="button"
                  className="btn green inline tour-btn-sm"
                  onClick={handleNext}
                >
                  {isLast ? (
                    <>
                      <Check size={14} strokeWidth={2.4} /> Empezar
                    </>
                  ) : (
                    <>
                      Siguiente <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
