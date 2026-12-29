export const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const TAP_PRIMARY = {
  scale: 0.96,
  transition: {
    type: 'spring' as const,
    stiffness: 520,
    damping: 32,
    mass: 0.6,
  },
};

export const HOVER_PRIMARY = {
  y: -1.5,
  scale: 1.01,
  transition: {
    type: 'spring' as const,
    stiffness: 460,
    damping: 28,
    mass: 0.65,
  },
};

export const PILL_LAYOUT = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 36,
  mass: 0.85,
};

export const SPRING_SNAPPY = PILL_LAYOUT;

export const ACCORDION_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 34,
  mass: 0.85,
};

export const ACCORDION_VARIANTS = {
  collapsed: { height: 0, opacity: 0 },
  expanded: { height: 'auto' as const, opacity: 1 },
};

export const DRAWER_BACKDROP = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.18, ease: EASE_OUT_EXPO },
};

export const DRAWER_OVERLAY = {
  initial: { y: 32, opacity: 0, scale: 0.985 },
  animate: { y: 0, opacity: 1, scale: 1 },
  exit: { y: 24, opacity: 0, scale: 0.985 },
  transition: {
    type: 'spring' as const,
    stiffness: 400,
    damping: 35,
    mass: 0.85,
  },
};

export const SPRING_MODAL = DRAWER_OVERLAY.transition;

export const DRAWER_SIDE_RIGHT = {
  initial: { x: '100%', opacity: 0.65 },
  animate: { x: 0, opacity: 1 },
  exit: { x: '100%', opacity: 0.65 },
  transition: {
    type: 'spring' as const,
    stiffness: 380,
    damping: 36,
    mass: 0.85,
  },
};

export const CHART_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.75,
};

export function primaryInteractiveProps(reduced: boolean | null, disabled = false) {
  if (reduced || disabled) {
    return { whileHover: undefined, whileTap: undefined };
  }
  return { whileHover: HOVER_PRIMARY, whileTap: TAP_PRIMARY };
}
