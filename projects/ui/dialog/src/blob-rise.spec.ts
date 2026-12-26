import { describe, expect, it } from 'vitest';
import { type UiBlobRiseGeometry, uiBlobRise, uiBlobStepsPath } from './blob-shape';

// A 366px floating pill on a 390px screen, the middle one of five buttons. The Flutter twin
// (`blob_shape_test.dart`) checks the same numbers.
const base: UiBlobRiseGeometry = {
  barWidth: 366, barHeight: 56, barRadius: 999, neckLeft: 153, neckRight: 213, cardLeft: 63, cardRight: 303,
  cardHeight: 128, gap: 18, progress: 1, radius: 20, fillet: 14,
};
const ends = (g: UiBlobRiseGeometry) => uiBlobRise(g).steps.map((s) => [Math.round(s.x * 100) / 100, Math.round(s.y * 100) / 100]);

describe('uiBlobRise', () => {
  it('is the bar alone at 0', () => {
    expect(uiBlobStepsPath(uiBlobRise({ ...base, progress: 0 }).steps)).toBe(
      'M0 28A28 28 0 0 1 28 0L338 0A28 28 0 0 1 366 28L366 28A28 28 0 0 1 338 56L28 56A28 28 0 0 1 0 28Z');
  });

  it('joins bar, neck and card with concave corners when open', () => {
    const { steps, card } = uiBlobRise(base);
    expect(card).toEqual({ left: 63, top: -146, right: 303, bottom: -18, radius: 20 });
    // Two joins a side, all turning the other way from the corners; 8 corners.
    const arcs = steps.filter((s) => s.kind === 'arc');
    expect(arcs.filter((a) => a.kind === 'arc' && !a.cw)).toHaveLength(4);
    expect(arcs.filter((a) => a.kind === 'arc' && a.cw)).toHaveLength(8);
    expect(ends(base).slice(2, 7)).toEqual([[144, 0], [153, -9], [153, -9], [144, -18], [83, -18]]);
  });

  it('is symmetrical', () => {
    const pts = ends(base);
    const mirrored = pts.map(([x, y]) => `${Math.round((366 - x) * 100) / 100},${y}`);
    for (const m of mirrored) expect(pts.map((p) => p.join(','))).toContain(m);
  });

  it('swells from the button: narrower than the card and lower half way, and never outside it', () => {
    let last = 0;
    for (let p = 0.02; p <= 1; p += 0.02) {
      const { card } = uiBlobRise({ ...base, progress: p });
      expect(card.left).toBeGreaterThanOrEqual(63);
      expect(card.right - card.left).toBeGreaterThan(last);
      expect(card.top).toBeLessThan(card.bottom);
      last = card.right - card.left;
    }
  });

  it('overshoots upwards only', () => {
    const { card } = uiBlobRise({ ...base, progress: 1.05 });
    expect(card.top).toBeCloseTo(-153.3);
    expect([card.left, card.right, card.bottom]).toEqual([63, 303, -18]);
  });

  it('meets the rounded end of a pill where the first button stands over it', () => {
    const g = { ...base, neckLeft: 7, neckRight: 67, cardLeft: 0, cardRight: 240 };
    const steps = uiBlobRise(g).steps;
    // The join ends on the bar's corner circle, not on a flat top that isn't there.
    const touch = steps[1];
    expect(Math.hypot(touch.x - 28, touch.y - 28)).toBeCloseTo(28, 5);
    expect(touch.x).toBeLessThan(7);
    expect(touch.y).toBeGreaterThan(0);
    // The last button is its mirror image.
    const last = uiBlobRise({ ...g, neckLeft: 366 - 67, neckRight: 366 - 7, cardLeft: 126, cardRight: 366 }).steps;
    expect(last.some((s) => Math.abs(s.x - (366 - touch.x)) < 1e-6 && Math.abs(s.y - touch.y) < 1e-6)).toBe(true);
  });

  it('a card flush with its neck has no step beside it on the way', () => {
    for (const progress of [0.2, 0.5, 0.7, 0.9, 1]) {
      const { steps, card } = uiBlobRise({ ...base, neckLeft: 0, neckRight: 67, cardLeft: 0, cardRight: 240, progress });
      // Up the left side: the card's own side is the neck's.
      const side = steps.filter((s) => s.y < -2 && s.y > card.top + card.radius + 0.01 && s.x < 30).map((s) => s.x);
      expect([...new Set(side)]).toEqual([card.left]);
    }
  });

  it('has no gaps, spikes or NaN at any moment, position or bar', () => {
    for (const barRadius of [0, 12, 28, 999]) for (const at of [0, 73, 146, 219, 292]) for (let p = 0; p <= 1.06; p += 0.05) {
      const mid = at + 36.6;
      const cardLeft = Math.max(-0, Math.min(mid - 120, 366 - 240));
      const { steps } = uiBlobRise({ ...base, barRadius, neckLeft: Math.max(mid - 30, cardLeft), neckRight: Math.min(mid + 30, cardLeft + 240), cardLeft, cardRight: cardLeft + 240, progress: p });
      let prev = steps[0];
      for (const s of steps.slice(1)) {
        expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
        // An arc's ends are never further apart than its circle is wide, or SVG would grow it.
        if (s.kind === 'arc') expect(Math.hypot(s.x - prev.x, s.y - prev.y)).toBeLessThanOrEqual(2 * s.r + 0.01);
        prev = s;
      }
    }
  });
});
