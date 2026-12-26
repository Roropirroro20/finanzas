import { afterEach, describe, expect, it, vi } from 'vitest';
import { getHasSeenTour, setHasSeenTour } from '../storage';
import { computeTooltipPosition, type SpotlightRect } from '../tourPlacement';

function intersects(a: SpotlightRect, b: SpotlightRect): boolean {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  return x2 > x1 && y2 > y1;
}

describe('computeTooltipPosition', () => {
  const tooltipSize = { w: 356, h: 210 };

  it('places tooltip cleanly below desktop hero card without overlapping cutouts', () => {
    const hero: SpotlightRect = { x: 268, y: 78, w: 620, h: 240 };
    const monthNav: SpotlightRect = { x: 268, y: 14, w: 220, h: 36 };
    const vp = { w: 1440, h: 900 };

    const pos = computeTooltipPosition({
      anchor: hero,
      cutouts: [hero, monthNav],
      tooltipSize,
      viewport: vp,
      isDesktop: true,
    });

    const tipRect = { x: pos.x, y: pos.y, w: tooltipSize.w, h: tooltipSize.h };
    expect(pos.placement).toBe('bottom');
    expect(pos.overlapArea).toBe(0);
    expect(intersects(tipRect, hero)).toBe(false);
    expect(intersects(tipRect, monthNav)).toBe(false);
    expect(pos.x).toBeGreaterThanOrEqual(16);
    expect(pos.x + tooltipSize.w).toBeLessThanOrEqual(vp.w - 16);
    expect(pos.y).toBeGreaterThanOrEqual(16);
    expect(pos.y + tooltipSize.h).toBeLessThanOrEqual(vp.h - 16);
  });

  it('places tooltip to the right of the desktop sidebar', () => {
    const sidebar: SpotlightRect = { x: 14, y: 98, w: 216, h: 360 };
    const vp = { w: 1440, h: 900 };

    const pos = computeTooltipPosition({
      anchor: sidebar,
      cutouts: [sidebar],
      tooltipSize,
      viewport: vp,
      isDesktop: true,
    });

    expect(pos.placement).toBe('right');
    expect(pos.overlapArea).toBe(0);
    expect(pos.x).toBeGreaterThanOrEqual(sidebar.x + sidebar.w);
  });

  it('places tooltip above mobile FAB and bottom TabBar without clipping', () => {
    const mobileTooltip = { w: 336, h: 196 };
    const vp = { w: 360, h: 800 };
    const fab: SpotlightRect = { x: 288, y: 664, w: 62, h: 62 };

    const posFab = computeTooltipPosition({
      anchor: fab,
      cutouts: [fab],
      tooltipSize: mobileTooltip,
      viewport: vp,
      isDesktop: false,
    });
    expect(posFab.placement).toBe('top');
    expect(posFab.overlapArea).toBe(0);
    expect(posFab.x).toBeGreaterThanOrEqual(12);
    expect(posFab.x + mobileTooltip.w).toBeLessThanOrEqual(vp.w - 12);
    expect(posFab.y).toBeGreaterThanOrEqual(12);
    expect(posFab.y + mobileTooltip.h).toBeLessThan(fab.y);

    const tabBar: SpotlightRect = { x: 2, y: 734, w: 356, h: 64 };
    const posTab = computeTooltipPosition({
      anchor: tabBar,
      cutouts: [tabBar],
      tooltipSize: mobileTooltip,
      viewport: vp,
      isDesktop: false,
    });
    expect(posTab.placement).toBe('top');
    expect(posTab.overlapArea).toBe(0);
    expect(posTab.y + mobileTooltip.h).toBeLessThan(tabBar.y);
  });

  it('clamps tooltip inside viewport on top-right header controls in mobile 390px', () => {
    const mobileTooltip = { w: 356, h: 196 };
    const vp = { w: 390, h: 844 };
    const eye: SpotlightRect = { x: 300, y: 10, w: 40, h: 40 };

    const pos = computeTooltipPosition({
      anchor: eye,
      cutouts: [eye],
      tooltipSize: mobileTooltip,
      viewport: vp,
      isDesktop: false,
    });

    expect(pos.placement).toBe('bottom');
    expect(pos.overlapArea).toBe(0);
    expect(pos.x).toBeGreaterThanOrEqual(12);
    expect(pos.x + mobileTooltip.w).toBeLessThanOrEqual(vp.w - 12);
    expect(pos.y).toBeGreaterThan(eye.y + eye.h);
  });

  it('centers tooltip safely when anchor is null', () => {
    const vp = { w: 390, h: 844 };
    const pos = computeTooltipPosition({
      anchor: null,
      cutouts: [],
      tooltipSize: { w: 340, h: 200 },
      viewport: vp,
      isDesktop: false,
    });
    expect(pos.placement).toBe('center');
    expect(pos.x).toBe(25);
    expect(pos.y).toBe(322);
  });
});

describe('tour persistence by uid', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stores and reads seen status independently per uid', () => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => {
        data.set(k, v);
      },
      removeItem: (k: string) => {
        data.delete(k);
      },
    });

    expect(getHasSeenTour('user-a')).toBe(false);
    expect(getHasSeenTour('user-b')).toBe(false);

    setHasSeenTour('user-a', true);
    expect(getHasSeenTour('user-a')).toBe(true);
    expect(getHasSeenTour('user-b')).toBe(false);

    setHasSeenTour('user-a', false);
    expect(getHasSeenTour('user-a')).toBe(false);
  });
});
