import { describe, expect, it } from 'vitest';
import { type UiToolbarRect, uiFitCount, uiPlaceToolbar } from './place';

const bounds = { x: 0, y: 0, w: 1000, h: 700 };
const size = { w: 200, h: 42 };
const covers = (at: { x: number; y: number }, s: { w: number; h: number }, r: UiToolbarRect) =>
  at.x < r.x + r.w && r.x < at.x + s.w && at.y < r.y + r.h && r.y < at.y + s.h;

describe('uiPlaceToolbar', () => {
  it('sits above, centred; below when there is no room above', () => {
    expect(uiPlaceToolbar({ x: 400, y: 300, w: 100, h: 50 }, size, bounds)).toEqual({ x: 350, y: 246, side: 'top' });
    expect(uiPlaceToolbar({ x: 400, y: 30, w: 100, h: 50 }, size, bounds)).toEqual({ x: 350, y: 92, side: 'bottom' });
    // More room asked for above: a knob is there.
    expect(uiPlaceToolbar({ x: 400, y: 300, w: 100, h: 50 }, size, bounds, { gapAbove: 50 }).y).toBe(208);
    expect(uiPlaceToolbar({ x: 400, y: 300, w: 100, h: 50 }, size, bounds, { placement: 'bottom' }).side).toBe('bottom');
  });

  it('goes beside something too tall to go above or below, and over it only when there is nowhere else', () => {
    expect(uiPlaceToolbar({ x: 100, y: 10, w: 300, h: 680 }, size, bounds)).toMatchObject({ x: 412, side: 'right' });
    expect(uiPlaceToolbar({ x: 600, y: 10, w: 390, h: 680 }, size, bounds)).toMatchObject({ x: 388, side: 'left' });
    expect(uiPlaceToolbar({ x: 10, y: 10, w: 980, h: 680 }, size, bounds)).toEqual({ x: 400, y: 8, side: 'over' });
    // Against the end that covers less of it.
    expect(uiPlaceToolbar({ x: 10, y: -200, w: 980, h: 880 }, size, bounds)).toMatchObject({ y: 650, side: 'over' });
  });

  it('beside the frame, level with the object, on the side the object is nearer to', () => {
    const avoid = { x: 300, y: 0, w: 400, h: 700 };
    const column = { w: 42, h: 200 };
    expect(uiPlaceToolbar({ x: 600, y: 300, w: 50, h: 50 }, column, bounds, { avoid })).toEqual({ x: 712, y: 225, side: 'right' });
    expect(uiPlaceToolbar({ x: 320, y: 10, w: 50, h: 50 }, column, bounds, { avoid })).toEqual({ x: 246, y: 8, side: 'left' });
    // Room on the far side only.
    expect(uiPlaceToolbar({ x: 20, y: 300, w: 50, h: 50 }, column, bounds, { avoid: { x: 10, y: 0, w: 400, h: 700 } })).toMatchObject({ x: 422, side: 'right' });
    // No room beside it at all: next to the object, as without it.
    expect(uiPlaceToolbar({ x: 400, y: 300, w: 100, h: 50 }, size, bounds, { avoid: { x: 20, y: 0, w: 960, h: 700 } }).side).toBe('top');
    // An object sticking out of the frame is cleared too.
    expect(uiPlaceToolbar({ x: 600, y: 300, w: 200, h: 50 }, column, bounds, { avoid })).toMatchObject({ x: 812, side: 'right' });
  });

  it('is always inside the bounds, and never over the anchor unless it says so', () => {
    for (const avoid of [null, { x: 300, y: 40, w: 400, h: 620 }])
      for (let x = -300; x <= 1200; x += 75)
        for (let y = -300; y <= 900; y += 75)
          for (const [w, h] of [[6, 6], [200, 60], [900, 40], [60, 650], [980, 680]]) {
            const anchor = { x, y, w, h };
            const at = uiPlaceToolbar(anchor, size, bounds, { avoid });
            expect(at.x).toBeGreaterThanOrEqual(8);
            expect(at.x + size.w).toBeLessThanOrEqual(992);
            expect(at.y).toBeGreaterThanOrEqual(8);
            expect(at.y + size.h).toBeLessThanOrEqual(692);
            if (at.side !== 'over') expect(covers(at, size, anchor), JSON.stringify({ anchor, at })).toBe(false);
          }
  });
});

describe('uiFitCount', () => {
  it('keeps everything that fits, and leaves room for More when something does not', () => {
    expect(uiFitCount([30, 30, 30], 94, 30, 2)).toBe(3);
    // 3 don't fit in 93; one and More do (62), two and More (94) don't.
    expect(uiFitCount([30, 30, 30], 93, 30, 2)).toBe(1);
    expect(uiFitCount([30, 30, 30], 94, 30, 2, true)).toBe(2);
    expect(uiFitCount([30], 10, 30, 2)).toBe(0);
  });
});
