/**
 * The outline of a blob toast: a pill that grows a card beneath it as one shape.
 *
 * `progress` 0 is the pill alone; 1 is the pill as a tab on a `width` x `bodyHeight` card, with a
 * concave join where the tab's sides meet the card's shoulders. In between the card grows out of the
 * pill's lower half. Above 1 (a spring overshooting) only the card's bottom edge moves further.
 *
 * The Flutter twin (`blob_shape.dart`) builds the same pieces from the same numbers.
 */
export interface UiBlobGeometry {
  /** Width of the card, and of the box the pill is placed in. */
  width: number;
  pillWidth: number;
  pillHeight: number;
  /** Height of the card below the pill when fully open. */
  bodyHeight: number;
  /** Where the pill sits over the card. `left` / `right` are flush with that side. */
  align: 'left' | 'center' | 'right';
  progress: number;
  /** Corner radius of the card. */
  radius: number;
  /** Radius of the concave join between tab and card. */
  fillet: number;
}

/** One closed piece of the outline, all drawn clockwise so they add up under either fill rule. */
export type UiBlobPiece =
  | { kind: 'rrect'; left: number; top: number; right: number; bottom: number; radius: number }
  | { kind: 'rect'; left: number; top: number; right: number; bottom: number }
  /** The sliver that rounds an inside corner at (x, y); `side` is the way the card runs from it. */
  | { kind: 'fillet'; x: number; y: number; r: number; side: -1 | 1 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The pieces whose union is the blob. The first is always the pill. */
export function uiBlobPieces(g: UiBlobGeometry): UiBlobPiece[] {
  const { width: W, pillHeight: ph, bodyHeight: H } = g;
  const pw = Math.min(g.pillWidth, W);
  const p = Math.max(0, g.progress);
  const pc = Math.min(1, p);
  const rp = ph / 2;
  const x0 = g.align === 'left' ? 0 : g.align === 'right' ? W - pw : (W - pw) / 2;
  const xr = x0 + pw;
  const pieces: UiBlobPiece[] = [{ kind: 'rrect', left: x0, top: 0, right: xr, bottom: ph, radius: rp }];
  if (p <= 0 || H <= 0) return pieces;

  // The card: from the flat part of the pill's lower half out to the full box.
  const l = lerp(Math.min(x0 + rp, (x0 + xr) / 2), 0, pc);
  const r = lerp(Math.max(xr - rp, (x0 + xr) / 2), W, pc);
  const t = lerp(rp, ph, pc);
  const b = ph + H * p;
  const rb = Math.max(0, Math.min(g.radius, (b - t) / 2, (r - l) / 2));
  pieces.push({ kind: 'rrect', left: l, top: t, right: r, bottom: b, radius: rb });

  // The neck squares off the pill's lower half down to the card, one half per side.
  const cx = (x0 + xr) / 2;
  for (const side of [-1, 1] as const) {
    const pillEdge = side < 0 ? x0 : xr;
    const cardEdge = side < 0 ? l : r;
    const flush = side < 0 ? x0 < 0.5 : W - xr < 0.5;
    if (flush) {
      // The tab's side runs straight into the card's: cover the card's rounded corner too.
      pieces.push(rect(cx, cardEdge, rp, t + rb));
      continue;
    }
    const shoulder = (cardEdge - pillEdge) * side;
    // Never past the flat part of the card's top edge.
    const neckEdge = side < 0 ? Math.max(pillEdge, cardEdge + rb) : Math.min(pillEdge, cardEdge - rb);
    if ((neckEdge - cx) * side > 0 && t > rp) pieces.push(rect(cx, neckEdge, rp, t));
    const f = Math.min(g.fillet, t - rp, shoulder - rb);
    if (f > 0.05) pieces.push({ kind: 'fillet', x: pillEdge, y: t, r: f, side });
  }
  return pieces;
}

function rect(x1: number, x2: number, top: number, bottom: number): UiBlobPiece {
  return { kind: 'rect', left: Math.min(x1, x2), top, right: Math.max(x1, x2), bottom };
}

const n = (v: number) => String(Math.round(v * 100) / 100);

/** The blob as SVG path data. */
export function uiBlobPath(g: UiBlobGeometry): string {
  return uiBlobPieces(g).map((s) => {
    if (s.kind === 'rect') return `M${n(s.left)} ${n(s.top)}H${n(s.right)}V${n(s.bottom)}H${n(s.left)}Z`;
    if (s.kind === 'fillet') {
      const { x, y, r, side } = s;
      // Clockwise both ways: along the card's top to the corner, up the tab, and back round the arc.
      return side < 0
        ? `M${n(x)} ${n(y - r)}V${n(y)}H${n(x - r)}A${n(r)} ${n(r)} 0 0 0 ${n(x)} ${n(y - r)}Z`
        : `M${n(x + r)} ${n(y)}H${n(x)}V${n(y - r)}A${n(r)} ${n(r)} 0 0 0 ${n(x + r)} ${n(y)}Z`;
    }
    const { left: l, top: t, right: r, bottom: b } = s;
    const q = Math.max(0, Math.min(s.radius, (r - l) / 2, (b - t) / 2));
    const a = `A${n(q)} ${n(q)} 0 0 1 `;
    return `M${n(l + q)} ${n(t)}H${n(r - q)}${a}${n(r)} ${n(t + q)}V${n(b - q)}${a}${n(r - q)} ${n(b)}H${n(l + q)}${a}${n(l)} ${n(b - q)}V${n(t + q)}${a}${n(l + q)} ${n(t)}Z`;
  }).join('');
}

/**
 * The blob grown upwards out of a bar: the bar, a neck that rises from one button, and a card on top
 * of it, as one outline. Same join, corners and spring as the toast; `progress` 0 is the bar alone.
 *
 * Coordinates start at the bar's top left corner, so the card is at negative y, and at negative x too
 * when it is wider than the bar on that side.
 */
export interface UiBlobRiseGeometry {
  barWidth: number;
  barHeight: number;
  /** Corner radius of the bar; capped at half its height, as CSS does. */
  barRadius: number;
  /** The neck's sides when open: the part of the button the card stands on. */
  neckLeft: number;
  neckRight: number;
  /** The card's sides when open. They hold the neck between them. */
  cardLeft: number;
  cardRight: number;
  cardHeight: number;
  /** Space between the bar and the card, crossed by the neck. */
  gap: number;
  progress: number;
  /** Corner radius of the card. */
  radius: number;
  /** Radius of the concave joins, bar to neck and neck to card. */
  fillet: number;
}

/** One step of the outline: move, line, or an arc of radius `r` (`cw` false for the concave joins). */
export type UiBlobStep = { kind: 'move' | 'line'; x: number; y: number } | { kind: 'arc'; x: number; y: number; r: number; cw: boolean };

export interface UiBlobRise {
  /** The outline, clockwise, one closed contour. */
  steps: UiBlobStep[];
  /** The card as it is now, for clipping what stands on it. */
  card: { left: number; top: number; right: number; bottom: number; radius: number };
}

/** The outline of a bar with a card growing up out of one of its buttons. */
export function uiBlobRise(g: UiBlobRiseGeometry): UiBlobRise {
  const { barWidth: W, barHeight: H, fillet: F } = g;
  const R = Math.max(0, Math.min(g.barRadius, W / 2, H / 2));
  const p = Math.max(0, g.progress);
  const pc = Math.min(1, p);
  // The neck starts narrower than the button and swells to it.
  const mid = (g.neckLeft + g.neckRight) / 2;
  const half = ((g.neckRight - g.neckLeft) / 2) * lerp(0.6, 1, pc);
  const nl = mid - half;
  const nr = mid + half;
  // A card that ends flush with the neck keeps to it all the way, so there is never a step between them.
  const l = g.cardLeft >= g.neckLeft ? nl : lerp(nl, Math.min(g.cardLeft, nl), pc);
  const r = g.cardRight <= g.neckRight ? nr : lerp(nr, Math.max(g.cardRight, nr), pc);
  const top = -(g.gap + g.cardHeight) * p;
  const bottom = -g.gap * pc;
  const rt = Math.max(0, Math.min(g.radius, (r - l) / 2, (bottom - top) * 0.6));
  const rb = Math.max(0, Math.min(g.radius, (r - l) / 2, (bottom - top) * 0.4));

  /** One side, in distances outwards from the neck and inwards from the bar's own edge `e`. */
  const side = (shoulder: number, e: number) => {
    const join = Math.min(F, -bottom / 2);
    // Too narrow a shoulder for the corner and the join: both shrink together.
    const k = rb + join > 0 ? Math.min(1, shoulder / (rb + join)) : 0;
    const flush = shoulder < 0.5;
    const corner = flush ? 0 : rb * k;
    const upper = flush ? 0 : join * k;
    const f = Math.max(0, Math.min(F, flush ? -top - rt : -bottom - upper));
    // The lower join touches the bar's flat top, or its rounded corner when the neck stands over it.
    const cx = e - f;
    if (cx >= R || f <= 0) return { corner, upper, f, rise: f, touchX: cx, touchY: f > 0 || e >= R ? 0 : R - Math.sqrt(R * R - (R - e) * (R - e)), over: cx < R };
    const cy = R - Math.sqrt(Math.max(0, (R + f) * (R + f) - (R - cx) * (R - cx)));
    const s = R / (R + f);
    return { corner, upper, f, rise: -cy, touchX: R + (cx - R) * s, touchY: R + (cy - R) * s, over: true };
  };

  const steps: UiBlobStep[] = [];
  const line = (x: number, y: number) => steps.push({ kind: 'line', x, y });
  const arc = (x: number, y: number, radius: number, cw = true) => {
    if (radius < 0.01) line(x, y);
    else steps.push({ kind: 'arc', x, y, r: radius, cw });
  };
  const card = { left: l, top, right: r, bottom, radius: rt };
  steps.push({ kind: 'move', x: 0, y: R });
  if (p <= 0 || g.cardHeight <= 0) {
    arc(R, 0, R);
    line(W - R, 0);
    arc(W, R, R);
  } else {
    const a = side(nl - l, nl);
    const b = side(r - nr, W - nr);
    if (a.over) arc(a.touchX, a.touchY, R);
    else {
      arc(R, 0, R);
      line(a.touchX, 0);
    }
    arc(nl, a.f > 0 ? -a.rise : a.touchY, a.f, false);
    line(nl, bottom + a.upper);
    arc(nl - a.upper, bottom, a.upper, false);
    line(l + a.corner, bottom);
    arc(l, bottom - a.corner, a.corner);
    line(l, top + rt);
    arc(l + rt, top, rt);
    line(r - rt, top);
    arc(r, top + rt, rt);
    line(r, bottom - b.corner);
    arc(r - b.corner, bottom, b.corner);
    line(nr + b.upper, bottom);
    arc(nr, bottom + b.upper, b.upper, false);
    line(nr, b.f > 0 ? -b.rise : b.touchY);
    arc(W - b.touchX, b.touchY, b.f, false);
    if (!b.over) line(W - R, 0);
    arc(W, R, R);
  }
  line(W, H - R);
  arc(W - R, H, R);
  line(R, H);
  arc(0, H - R, R);
  return { steps, card };
}

/** Outline steps as SVG path data, moved by (`dx`, `dy`). */
export function uiBlobStepsPath(steps: readonly UiBlobStep[], dx = 0, dy = 0): string {
  return steps.map((s) => {
    const at = `${n(s.x + dx)} ${n(s.y + dy)}`;
    if (s.kind === 'arc') return `A${n(s.r)} ${n(s.r)} 0 0 ${s.cw ? 1 : 0} ${at}`;
    return `${s.kind === 'move' ? 'M' : 'L'}${at}`;
  }).join('') + 'Z';
}

/** A damped spring stepped by hand, so the toast can overshoot a little as the card lands. */
export class UiBlobSpring {
  value = 0;
  velocity = 0;
  target = 0;
  constructor(readonly stiffness = 260, readonly damping = 24) {}

  get resting(): boolean {
    return Math.abs(this.target - this.value) < 0.001 && Math.abs(this.velocity) < 0.01;
  }

  /** Advances by `dt` seconds. Closing never bounces: the value stops at 0. */
  step(dt: number): void {
    let left = Math.min(dt, 0.064);
    while (left > 0) {
      const h = Math.min(left, 0.004);
      this.velocity += (this.stiffness * (this.target - this.value) - this.damping * this.velocity) * h;
      this.value += this.velocity * h;
      left -= h;
    }
    if (this.value < 0) { this.value = 0; this.velocity = 0; }
    if (this.resting) { this.value = this.target; this.velocity = 0; }
  }
}
