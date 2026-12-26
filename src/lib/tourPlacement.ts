export interface ViewportBox {
  w: number;
  h: number;
}

export interface SpotlightRect {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
}

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface TooltipPositionResult {
  x: number;
  y: number;
  placement: TooltipPlacement;
  overlapArea: number;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function intersectArea(a: SpotlightRect, b: SpotlightRect): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  if (x2 <= x1 || y2 <= y1) return 0;
  return (x2 - x1) * (y2 - y1);
}

function totalOverlap(candidate: SpotlightRect, cutouts: SpotlightRect[]): number {
  return cutouts.reduce((sum, rect) => sum + intersectArea(candidate, rect), 0);
}

export function computeTooltipPosition(params: {
  anchor: SpotlightRect | null;
  cutouts: SpotlightRect[];
  tooltipSize: ViewportBox;
  viewport: ViewportBox;
  isDesktop?: boolean;
}): TooltipPositionResult {
  const { anchor, cutouts, tooltipSize, viewport } = params;
  const isDesktop = params.isDesktop ?? viewport.w >= 960;
  const margin = isDesktop ? 16 : 12;
  const gap = 14;

  const maxX = Math.max(margin, viewport.w - tooltipSize.w - margin);
  const maxY = Math.max(margin, viewport.h - tooltipSize.h - margin);

  if (!anchor) {
    const cx = clamp((viewport.w - tooltipSize.w) / 2, margin, maxX);
    const cy = clamp((viewport.h - tooltipSize.h) / 2, margin, maxY);
    const box: SpotlightRect = { x: cx, y: cy, w: tooltipSize.w, h: tooltipSize.h };
    return {
      x: cx,
      y: cy,
      placement: 'center',
      overlapArea: totalOverlap(box, cutouts),
    };
  }

  let sides: Array<'top' | 'bottom' | 'left' | 'right'>;
  if (isDesktop) {
    if (anchor.x < 100 && anchor.h > 250) {
      sides = ['right', 'bottom', 'top', 'left'];
    } else {
      sides = ['bottom', 'top', 'left', 'right'];
    }
  } else {
    const anchorCenterY = anchor.y + anchor.h / 2;
    if (anchorCenterY < viewport.h * 0.48) {
      sides = ['bottom', 'top', 'right', 'left'];
    } else {
      sides = ['top', 'bottom', 'left', 'right'];
    }
  }

  const candidates: TooltipPositionResult[] = sides.map((side) => {
    let rawX = anchor.x + (anchor.w - tooltipSize.w) / 2;
    let rawY = anchor.y + (anchor.h - tooltipSize.h) / 2;

    if (side === 'bottom') {
      rawY = anchor.y + anchor.h + gap;
    } else if (side === 'top') {
      rawY = anchor.y - tooltipSize.h - gap;
    } else if (side === 'right') {
      rawX = anchor.x + anchor.w + gap;
      // Align gently with top area of tall anchors like sidebar
      if (anchor.h > tooltipSize.h + 40) {
        rawY = anchor.y + 12;
      }
    } else if (side === 'left') {
      rawX = anchor.x - tooltipSize.w - gap;
    }

    const x = Math.round(clamp(rawX, margin, maxX));
    const y = Math.round(clamp(rawY, margin, maxY));
    const box: SpotlightRect = { x, y, w: tooltipSize.w, h: tooltipSize.h };

    return {
      x,
      y,
      placement: side,
      overlapArea: totalOverlap(box, cutouts),
    };
  });

  const clean = candidates.find((c) => c.overlapArea === 0);
  if (clean) return clean;

  return candidates.reduce((best, curr) =>
    curr.overlapArea < best.overlapArea ? curr : best
  );
}
