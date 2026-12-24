import { Component, ElementRef, afterRenderEffect, input, linkedSignal, viewChildren } from '@angular/core';

/** An axis-aligned rectangle in stage units. */
export interface UiRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A guide line to draw: vertical at x = `at` spanning y from..to, or horizontal at y = `at`. */
export interface UiGuide {
  orientation: 'vertical' | 'horizontal';
  at: number;
  from: number;
  to: number;
}

export interface UiSnapResult {
  /** Offset to add to the moving rect so it snaps. */
  dx: number;
  dy: number;
  guides: UiGuide[];
}

/**
 * Snaps a moving rectangle's edges and centre to those of other rectangles (and any extra lines,
 * such as the stage's own centre). Each axis snaps independently to its closest candidate within
 * `threshold` stage units.
 *
 * Pure: give it rects in stage units, get back an offset and the guides to show.
 */
export function uiSnap(
  moving: UiRect,
  targets: readonly UiRect[],
  threshold: number,
  extra: { vertical?: readonly number[]; horizontal?: readonly number[] } = {},
): UiSnapResult {
  const xs = [moving.x, moving.x + moving.w / 2, moving.x + moving.w];
  const ys = [moving.y, moving.y + moving.h / 2, moving.y + moving.h];

  type Candidate = { line: number; span: [number, number] };
  const vertical: Candidate[] = (extra.vertical ?? []).map((line) => ({ line, span: [-1e9, 1e9] }));
  const horizontal: Candidate[] = (extra.horizontal ?? []).map((line) => ({ line, span: [-1e9, 1e9] }));
  for (const t of targets) {
    for (const line of [t.x, t.x + t.w / 2, t.x + t.w]) vertical.push({ line, span: [t.y, t.y + t.h] });
    for (const line of [t.y, t.y + t.h / 2, t.y + t.h]) horizontal.push({ line, span: [t.x, t.x + t.w] });
  }

  const best = (values: number[], candidates: Candidate[]) => {
    let result: { delta: number; line: number; span: [number, number] } | null = null;
    for (const v of values)
      for (const c of candidates) {
        const delta = c.line - v;
        if (Math.abs(delta) <= threshold && (!result || Math.abs(delta) < Math.abs(result.delta)))
          result = { delta, line: c.line, span: c.span };
      }
    return result;
  };

  const bx = best(xs, vertical);
  const by = best(ys, horizontal);
  const dx = bx?.delta ?? 0;
  const dy = by?.delta ?? 0;
  const guides: UiGuide[] = [];
  const snapped = { x: moving.x + dx, y: moving.y + dy, w: moving.w, h: moving.h };

  // A guide spans the moving rect and the rect it snapped to, so you can see what lined up.
  if (bx) {
    const infinite = bx.span[0] < -1e8;
    const from = infinite ? snapped.y : Math.min(snapped.y, bx.span[0]);
    const to = infinite ? snapped.y + snapped.h : Math.max(snapped.y + snapped.h, bx.span[1]);
    guides.push({ orientation: 'vertical', at: bx.line, from, to });
  }
  if (by) {
    const infinite = by.span[0] < -1e8;
    const from = infinite ? snapped.x : Math.min(snapped.x, by.span[0]);
    const to = infinite ? snapped.x + snapped.w : Math.max(snapped.x + snapped.w, by.span[1]);
    guides.push({ orientation: 'horizontal', at: by.line, from, to });
  }
  return { dx, dy, guides };
}

/** The axis-aligned bounds of a rotated box. */
export function uiRotatedBounds(box: UiRect & { rotate?: number }): UiRect {
  const rad = ((box.rotate ?? 0) * Math.PI) / 180;
  if (!rad) return { x: box.x, y: box.y, w: box.w, h: box.h };
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const w = box.w * cos + box.h * sin;
  const h = box.w * sin + box.h * cos;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** The transform that makes a 1px dot the guide's line, on whole device pixels so it stays crisp. */
function uiGuideTransform(g: UiGuide | undefined, scale: number): string {
  if (!g) return 'scale(0)';
  const dpr = globalThis.devicePixelRatio || 1;
  const px = (v: number) => Math.round(v * dpr) / dpr;
  const at = px(g.at * scale - 0.5), from = px(g.from * scale), length = px((g.to - g.from) * scale);
  return g.orientation === 'vertical' ? `translate(${at}px, ${from}px) scale(1, ${length})` : `translate(${from}px, ${at}px) scale(${length}, 1)`;
}

/**
 * `ui-snap-guides` — draws guide lines from {@link uiSnap} over a positioned stage.
 *
 * The lines stay in the page and only their (paused) animation's transform changes, so guides that come, go and
 * move during a drag never have the page laid out or painted again (0.132.0).
 */
@Component({
  selector: 'ui-snap-guides',
  host: { 'aria-hidden': 'true' },
  template: `
    @for (i of lines(); track i) { <span class="g" #line></span> }
  `,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; z-index: 3; }
    .g { position: absolute; left: 0; top: 0; width: 1px; height: 1px; transform-origin: 0 0; transform: scale(0);
      background: var(--ui-color-accent, var(--ui-color-danger)); }
  `,
})
export class UiSnapGuides {
  guides = input<readonly UiGuide[]>([]);
  scale = input(1);

  /** As many lines as were ever needed at once (never fewer than two); the spare ones have no size. */
  protected readonly lines = linkedSignal<number, number[]>({
    source: () => this.guides().length,
    computation: (n, was) => (was && was.value.length >= n ? was.value : Array.from({ length: Math.max(2, n) }, (_, i) => i)),
  });
  private readonly line = viewChildren<ElementRef<HTMLElement>>('line');
  private readonly moves = new WeakMap<HTMLElement, Animation>();

  constructor() {
    afterRenderEffect({
      write: () => {
        const guides = this.guides(), k = this.scale();
        this.line().forEach(({ nativeElement: el }, i) => this.place(el, uiGuideTransform(guides[i], k)));
      },
    });
  }

  private place(el: HTMLElement, transform: string): void {
    const move = this.moves.get(el);
    if (move) return (move.effect as KeyframeEffect).setKeyframes({ transform: [transform, transform] });
    if (!el.animate) {
      el.style.transform = transform;
      return;
    }
    const made = el.animate({ transform: [transform, transform] }, { duration: 1, fill: 'both' });
    made.pause();
    this.moves.set(el, made);
  }
}
