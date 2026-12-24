/** A rectangle in the px of the container a toolbar floats in. */
export interface UiToolbarRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Which side of its anchor a floating toolbar is on; `over` when there was no room beside it. */
export type UiToolbarSide = 'top' | 'bottom' | 'left' | 'right' | 'over';

export interface UiPlaceToolbarOptions {
  /** Kept free inside the bounds. Default 8. */
  margin?: number;
  /** Distance from the anchor. Default 12. */
  gap?: number;
  /** Distance when above it (room for a rotate knob). Default `gap`. */
  gapAbove?: number | null;
  /** The side tried first. Default top. */
  placement?: 'top' | 'bottom';
  /**
   * Something to stay clear of altogether, such as the frame the design is drawn in: beside it (on the anchor's side
   * first), level with the anchor, wherever there is room. Only then is the anchor's own surroundings tried.
   */
  avoid?: UiToolbarRect | null;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

/**
 * Where a toolbar of `size` goes next to `anchor`, inside `bounds`: beside `avoid` when there is one with room; else the preferred side, else the opposite one,
 * else beside it (right, then left), centred on the anchor and shifted to stay inside. Only when none of the four has room does
 * it lie over the anchor, against whichever end of the bounds covers less of it.
 */
export function uiPlaceToolbar(
  anchor: UiToolbarRect,
  size: { w: number; h: number },
  bounds: UiToolbarRect,
  options: UiPlaceToolbarOptions = {},
): { x: number; y: number; side: UiToolbarSide } {
  const margin = options.margin ?? 8;
  const gap = options.gap ?? 12;
  const above = options.gapAbove ?? gap;
  const left = bounds.x + margin;
  const top = bounds.y + margin;
  // A toolbar bigger than its bounds starts at their start.
  const right = Math.max(left, bounds.x + bounds.w - margin - size.w);
  const bottom = Math.max(top, bounds.y + bounds.h - margin - size.h);

  const x = clamp(anchor.x + anchor.w / 2 - size.w / 2, left, right);
  const y = clamp(anchor.y + anchor.h / 2 - size.h / 2, top, bottom);
  if (options.avoid) {
    const a = options.avoid;
    // The anchor can stick out of what it is in: clear both.
    const toRight = Math.max(a.x + a.w, anchor.x + anchor.w) + gap;
    const toLeft = Math.min(a.x, anchor.x) - gap - size.w;
    const beside: { x: number; side: UiToolbarSide }[] = [];
    if (toRight <= right) beside.push({ x: Math.max(toRight, left), side: 'right' });
    if (toLeft >= left) beside.push({ x: Math.min(toLeft, right), side: 'left' });
    const near = anchor.x + anchor.w / 2 < a.x + a.w / 2 ? 'left' : 'right';
    const found = beside.find((b) => b.side === near) ?? beside[0];
    if (found) return { x: found.x, y, side: found.side };
  }

  const topY = anchor.y - above - size.h;
  const bottomY = anchor.y + anchor.h + gap;
  // An anchor scrolled past an end leaves plenty of room on the other side of it: stay inside there.
  const fits = {
    top: topY >= top,
    bottom: bottomY <= bottom,
  };
  const at = {
    top: { x, y: Math.min(topY, bottom), side: 'top' as const },
    bottom: { x, y: Math.max(bottomY, top), side: 'bottom' as const },
  };
  const first = options.placement ?? 'top';
  const second = first === 'top' ? 'bottom' : 'top';
  if (fits[first]) return at[first];
  if (fits[second]) return at[second];

  const rightX = anchor.x + anchor.w + gap;
  if (rightX <= right) return { x: Math.max(rightX, left), y, side: 'right' };
  const leftX = anchor.x - gap - size.w;
  if (leftX >= left) return { x: Math.min(leftX, right), y, side: 'left' };

  const covered = (at: number) => Math.max(0, Math.min(at + size.h, anchor.y + anchor.h) - Math.max(at, anchor.y));
  const [near, far] = first === 'top' ? [top, bottom] : [bottom, top];
  return { x, y: covered(far) < covered(near) ? far : near, side: 'over' };
}

/**
 * How many of `sizes`, in order, fit in `room` px with `gap` between them; when they don't all fit, a More button
 * of `more` px has to fit after them too. `alwaysMore`: it is there anyway.
 */
export function uiFitCount(sizes: readonly number[], room: number, more: number, gap = 0, alwaysMore = false): number {
  const total = sizes.reduce((sum, s) => sum + s, 0) + gap * Math.max(0, sizes.length - 1);
  if (total + (alwaysMore ? more + (sizes.length ? gap : 0) : 0) <= room + 0.5) return sizes.length;
  let used = more;
  let n = 0;
  for (const s of sizes) {
    if (used + gap + s > room + 0.5) break;
    used += gap + s;
    n++;
  }
  return n;
}
