import {
  Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, model, output, signal, untracked, viewChild,
} from '@angular/core';
import {
  UiPathBounds, UiPathContour, UiPathItem, UiPathPoint, UiPathXY, UiPointRef, allPoints, deletePoints, insertPoint, itemOp,
  moveHandle, movePoints, nearestOnPath, pathBounds, pathD, pullHandles, rotateContours, scaleContours, segmentCount,
  segmentPathD, toggleSmooth, translateContours,
} from './path';
import {
  UiBrush, UiInkSample, UiInkShape, brushSteadiness, inkArea, inkPiece, inkRadiusAt, pieceD, recognizeShape, shapeSamples,
  simulatedPressure,
} from './ink';
import { UI_LOUPE_ZOOM, uiLoupePlace } from './loupe';
import { uiHandleLayout } from './handles';
import type { UiBox } from './transform-box';

let editorSeq = 0;
let itemSeq = 0;

export type UiPathEditorMode = 'objects' | 'points' | 'draw' | 'pen';

/** A finished stroke in draw mode: what was drawn, and the area it paints (see `ink.ts`). */
export interface UiInkStroke {
  samples: UiInkSample[];
  brush: UiBrush;
  /** Convex pieces whose union is the painted area. */
  pieces: UiPathXY[][];
  /** Set when the stroke was held at the end and snapped to a shape. */
  shape: UiInkShape | null;
}

type Gesture =
  | { kind: 'point'; ref: UiPointRef; itemId: string; group: UiPointRef[]; before: UiPointRef[]; select: 'single' | 'keep' }
  | { kind: 'handle'; ref: UiPointRef; side: 'in' | 'out'; itemId: string }
  | { kind: 'convert'; ref: UiPointRef; itemId: string }
  | { kind: 'item'; itemId: string }
  | { kind: 'corner'; corner: 'nw' | 'ne' | 'se' | 'sw'; itemId: string; box: UiPathBounds }
  | { kind: 'rotate'; itemId: string; box: UiPathBounds }
  | { kind: 'segment'; itemId: string; contour: number; segment: number }
  | { kind: 'marquee'; additive: boolean; inside: boolean }
  | { kind: 'ink' }
  | { kind: 'anchor'; index: number; closing: boolean; last: boolean; placed?: boolean }
  | { kind: 'empty'; inside?: boolean };

interface Drag {
  gesture: Gesture;
  pointerId: number;
  pointerType: string;
  startClient: UiPathXY;
  startUnits: UiPathXY;
  startCenter: UiPathXY;
  origin: UiPathItem[];
  moved: boolean;
  /** A long press already did something; the release shouldn't. */
  pressed: boolean;
}

interface Ink {
  brush: UiBrush;
  samples: UiInkSample[];
  radii: number[];
  along: number;
  parts: string[];
  /** Where the pointer really is (the samples trail it slightly when the stroke is steadied). */
  raw: UiInkSample;
  snapped: UiInkShape | null;
  holdFrom: UiPathXY;
  pen: boolean;
  /** Started as a Shift-click line (it doesn't snap to a shape). */
  straight: boolean;
}

const LONG_PRESS_MS = 450;
const HOLD_TO_SNAP_MS = 600;
const DOUBLE_TAP_MS = 320;

/**
 * `ui-path-editor` — a vector editing surface. It draws `items` (outlines made of points with optional
 * curve handles, see `path.ts`) over an artboard and lets them be edited with a mouse, a finger or a pen.
 *
 * Four modes:
 * - **objects**: tap an item to select it, drag to move it, the corner knobs scale it and the top knob
 *   rotates it.
 * - **points** (Photoshop's Direct Selection): the selected item's points and handles show. Drag a point
 *   or a handle; tap an edge to add a point; double-tap a point to switch it between corner and curve;
 *   Shift-click or long-press to select several and move them together; drag across empty space with a
 *   mouse or pen to select a box of them. Alt-drag a handle to bend one side only (or set
 *   `freeHandles`), Alt-drag a corner to pull curve handles out of it, and hold Shift to keep to 45°.
 * - **pen** (Photoshop's Pen): tap to place corners, drag to place a curve, tap the first point to close
 *   the shape, tap the last point (or press Enter) to finish an open line. Starting on a loose end of
 *   the selected item carries that line on.
 * - **draw**: paint with `brush`. Pens report pressure; a finger or mouse gets it from speed. Once a pen
 *   has been used, fingers move the view instead of drawing (palm rejection, as `fingerDraws` 'auto').
 *   Hold still at the end of a stroke to snap it to a line, circle, ellipse, rectangle or triangle.
 *   Each finished stroke is reported through `stroke`: the host decides what it becomes.
 *   Shift-click draws a straight stroke: the editor remembers where the last stroke ended (a click is a
 *   dot there), and a press with Shift held strokes straight from that point to the new one with the
 *   current brush (eraser included), reported as one `stroke`; the new point is remembered, so Shift-clicks
 *   chain. While Shift is held a faint line shows where it will go. Dragging after a Shift-press carries
 *   on freehand from the new point, in the same stroke. `straightLine` does it without Shift (touch).
 *   Another brush or mode, or any change to `items` that isn't a stroke being kept (an undo), forgets the
 *   point; `clearLineStart()` does it by hand.
 *
 * The view zooms with a two-finger pinch or Ctrl/⌘ + wheel (a plain wheel scrolls the page), and pans by dragging empty space (or with two
 * fingers). It never mutates `items`: a finished gesture is reported once through `itemsChange`, so
 * the host owns undo. While a gesture runs, a draft is drawn instead (and reported through `itemsPreview`).
 *
 * **In place** (0.132.0): with a `box` it edits over the host's own canvas instead of in a view of its own.
 * Put it in the positioned stage the object is on; it fills that stage, transparent, and lays the path over `box`
 * (position, size and turn in stage units, with `scale` and `pointerScale` as `ui-transform-box`). Lines, points and
 * handles keep their size on screen. It doesn't draw the shapes themselves (see `paint`): the host shows the real object, following
 * `itemsPreview`. It never zooms or pans: a second finger drops the gesture, and pointers and wheels bubble to the host's canvas.
 */
@Component({
  selector: 'ui-path-editor',
  host: {
    class: 'ui-path-editor',
    tabindex: '0',
    role: 'application',
    '[attr.aria-label]': 'label()',
    '[attr.data-mode]': 'mode()',
    '[class.in-place]': 'inPlace()',
    '[style.--ui-path-px]': 'inPlace() ? 1 / visual() : null',
    '(keydown)': 'onKey($event)',
    '(keyup)': 'onKeyUp($event)',
    '(blur)': 'shift.set(false)',
  },
  template: `
    <svg #svg class="surface" [attr.viewBox]="viewBox()" preserveAspectRatio="none"
      (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up($event)" (pointercancel)="cancel($event)"
      (pointerleave)="hover.set(null); lineHover.set(null)" (wheel)="wheel($event)">
      <defs>
        <pattern [attr.id]="hatchId" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" class="hatch-bg" />
          <line x1="0" y1="0" x2="0" y2="8" class="hatch-line" />
        </pattern>
      </defs>
      <g [attr.transform]="placement()">
      @if (inPlace()) {
        <rect class="place-box" x="0" y="0" [attr.width]="width()" [attr.height]="height()" />
      }
      <g [attr.id]="contentId">
      @if (showArtboard() && !inPlace()) {
        <rect class="artboard" x="0" y="0" [attr.width]="width()" [attr.height]="height()" />
      }
      @for (item of view(); track item.id) {
        <path class="item" [class.cut]="op(item) === 'cut'" [class.intersect]="op(item) === 'intersect'" [class.exclude]="op(item) === 'exclude'"
          [class.dim]="mode() === 'points' && item.id !== selectedId()" [class.bare]="!painted()"
          [style.fill]="placedFill(item)"
          [attr.d]="d(item)" [attr.data-item]="item.id" fill-rule="nonzero"
          [attr.fill]="op(item) === 'cut' ? 'url(#' + hatchId + ')' : (item.fill || null)" />
      }

      @if (linePreview(); as l) {
        <line class="line-preview" [attr.x1]="l.from.x" [attr.y1]="l.from.y" [attr.x2]="l.to.x" [attr.y2]="l.to.y" />
      }
      @if (inkD()) {
        <path class="ink" [class.eraser]="inkEraser()" [attr.d]="inkD()" fill-rule="nonzero" [attr.fill]="inkEraser() ? null : (fill() || null)" />
      }
      </g>

      @if (mode() === 'objects' && placedFrame(); as f) {
        <!-- In place: small shapes keep clear of their handles, as in ui-transform-box. -->
        <g class="frame">
          <rect class="frame-box" [attr.x]="f.box.x" [attr.y]="f.box.y" [attr.width]="f.box.w" [attr.height]="f.box.h" />
          @if (f.body; as m) {
            <rect class="hit body" [attr.x]="m.x" [attr.y]="m.y" [attr.width]="m.w" [attr.height]="m.h" [attr.data-item]="selectedId()" />
          }
          <line class="frame-stem" [attr.x1]="f.knob.x" [attr.y1]="f.box.y" [attr.x2]="f.knob.x" [attr.y2]="f.knob.y" />
          <rect class="hit" [attr.x]="f.knob.hit.x" [attr.y]="f.knob.hit.y" [attr.width]="f.knob.hit.w" [attr.height]="f.knob.hit.h" data-rotate="1" />
          <circle class="knob rotate" [attr.cx]="f.knob.x" [attr.cy]="f.knob.y" [attr.r]="px(knob())" data-rotate="1" />
          @for (c of f.corners; track c.id) {
            <rect class="hit" [attr.x]="c.hit.x" [attr.y]="c.hit.y" [attr.width]="c.hit.w" [attr.height]="c.hit.h" [attr.data-corner]="c.id" />
            <circle class="knob" [attr.cx]="c.x" [attr.cy]="c.y" [attr.r]="px(knob())" [attr.data-corner]="c.id" />
          }
        </g>
      } @else if (mode() === 'objects' && selectedBox(); as b) {
        <g class="frame">
          <rect class="frame-box" [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" />
          <line class="frame-stem" [attr.x1]="b.x + b.w / 2" [attr.y1]="b.y" [attr.x2]="b.x + b.w / 2" [attr.y2]="b.y - px(28)" />
          @if (coarse) {
            <!-- Touch: invisible 44px targets under the drawn knobs, which stay small enough to see past. -->
            <circle class="hit" [attr.cx]="b.x + b.w / 2" [attr.cy]="b.y - px(28)" [attr.r]="px(22)" data-rotate="1" />
            @for (c of corners(b); track c.id) {
              <circle class="hit" [attr.cx]="c.x" [attr.cy]="c.y" [attr.r]="px(22)" [attr.data-corner]="c.id" />
            }
          }
          <circle class="knob rotate" [attr.cx]="b.x + b.w / 2" [attr.cy]="b.y - px(28)" [attr.r]="px(knob())" data-rotate="1" />
          @for (c of corners(b); track c.id) {
            <circle class="knob" [attr.cx]="c.x" [attr.cy]="c.y" [attr.r]="px(knob())" [attr.data-corner]="c.id" />
          }
        </g>
      }

      @if (mode() === 'points' && selectedItem(); as it) {
        <g class="points">
          <path class="outline" [attr.d]="d(it)" />
          @for (c of it.contours; track $index; let ci = $index) {
            @for (s of segments(c); track s) {
              <path class="seg-hit" [attr.d]="segD(c, s)" [attr.data-seg]="ci + ':' + s" />
            }
          }
          @if (coarse) {
            @for (h of handles(); track h.key) {
              <circle class="hit" [attr.cx]="h.at.x" [attr.cy]="h.at.y" [attr.r]="px(22)" [attr.data-handle]="h.key" />
            }
            @for (c of it.contours; track $index; let ci = $index) {
              @for (p of c.points; track $index; let pi = $index) {
                <circle class="hit" [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="px(22)" [attr.data-point]="ci + ':' + pi" />
              }
            }
          }
          @for (h of handles(); track h.key) {
            <line class="arm" [attr.x1]="h.from.x" [attr.y1]="h.from.y" [attr.x2]="h.at.x" [attr.y2]="h.at.y" />
            <circle class="knob handle" [attr.cx]="h.at.x" [attr.cy]="h.at.y" [attr.r]="px(knob() * 0.8)" [attr.data-handle]="h.key" />
          }
          @for (c of it.contours; track $index; let ci = $index) {
            @for (p of c.points; track $index; let pi = $index) {
              @if (p.in || p.out) {
                <circle class="knob point" [class.on]="isSelected(ci, pi)" [class.end]="!c.closed && (pi === 0 || pi === c.points.length - 1)"
                  [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="px(knob())" [attr.data-point]="ci + ':' + pi" />
              } @else {
                <rect class="knob point" [class.on]="isSelected(ci, pi)" [class.end]="!c.closed && (pi === 0 || pi === c.points.length - 1)"
                  [attr.x]="p.x - px(knob())" [attr.y]="p.y - px(knob())" [attr.width]="px(knob() * 2)" [attr.height]="px(knob() * 2)"
                  [attr.data-point]="ci + ':' + pi" />
              }
            }
          }
        </g>
      }

      @if (mode() === 'pen' && penPoints().length) {
        <g class="pen">
          <path class="pen-line" [attr.d]="penD()" />
          @if (rubberD(); as rb) { <path class="rubber" [attr.d]="rb" /> }
          @if (penPoints().at(-1); as lp) {
            @if (lp.in) {
              <line class="arm" [attr.x1]="lp.x" [attr.y1]="lp.y" [attr.x2]="lp.in.x" [attr.y2]="lp.in.y" />
              <circle class="knob handle" [attr.cx]="lp.in.x" [attr.cy]="lp.in.y" [attr.r]="px(knob() * 0.7)" />
            }
            @if (lp.out) {
              <line class="arm" [attr.x1]="lp.x" [attr.y1]="lp.y" [attr.x2]="lp.out.x" [attr.y2]="lp.out.y" />
              <circle class="knob handle" [attr.cx]="lp.out.x" [attr.cy]="lp.out.y" [attr.r]="px(knob() * 0.7)" />
            }
          }
          @for (p of penPoints(); track $index; let i = $index; let last = $last) {
            <rect class="knob point" [class.on]="last" [class.start]="i === 0 && penPoints().length > 1" [class.closable]="i === 0 && closable()"
              [attr.x]="p.x - px(knob())" [attr.y]="p.y - px(knob())" [attr.width]="px(knob() * 2)" [attr.height]="px(knob() * 2)" />
          }
        </g>
      }

      @if (marquee(); as m) {
        <rect class="marquee" [attr.x]="m.x" [attr.y]="m.y" [attr.width]="m.w" [attr.height]="m.h" />
      }
      </g>
    </svg>
    @if (loupeView(); as l) {
      <!-- A finger hides what it paints: this shows it, magnified, a little way off. -->
      <svg class="loupe" aria-hidden="true" [attr.viewBox]="l.box" [style.left.px]="l.left" [style.top.px]="l.top"
        [style.width.px]="l.size" [style.height.px]="l.size" [style.transform]="l.transform">
        <use [attr.href]="'#' + contentId" />
        <circle class="loupe-brush-out" [attr.cx]="l.u.x" [attr.cy]="l.u.y" [attr.r]="l.r" />
        <circle class="loupe-brush" [attr.cx]="l.u.x" [attr.cy]="l.u.y" [attr.r]="l.r" />
        <circle class="loupe-dot" [attr.cx]="l.u.x" [attr.cy]="l.u.y" [attr.r]="l.dot" />
      </svg>
    }
  `,
  styles: `
    :host { display: block; position: relative; overflow: hidden; touch-action: none; outline: none; user-select: none;
      -webkit-user-select: none; -webkit-touch-callout: none; background: var(--ui-color-surface-subtle); color: var(--ui-color-text); }
    :host(:focus-visible) { box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); }
    :host([data-mode="draw"]), :host([data-mode="pen"]) { cursor: crosshair; }
    .surface { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .artboard { fill: var(--ui-color-surface); stroke: var(--ui-color-border-strong); stroke-dasharray: calc(4px * var(--ui-path-px, 1)), calc(4px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; }
    .item { fill: var(--ui-color-text-muted); stroke: none; cursor: pointer; }
    :host([data-mode="draw"]) .item, :host([data-mode="pen"]) .item { cursor: inherit; }
    :host([data-mode="objects"]) .item:hover { fill: var(--ui-color-text-secondary); }
    .item.dim { opacity: .28; }
    .item.cut { stroke: var(--ui-color-danger); stroke-dasharray: calc(5px * var(--ui-path-px, 1)), calc(4px * var(--ui-path-px, 1)); stroke-width: calc(1.5px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; }
    .item.intersect, .item.exclude { fill-opacity: .45; stroke: var(--ui-color-primary); stroke-width: calc(1.5px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; }
    .item.intersect { stroke-dasharray: calc(2px * var(--ui-path-px, 1)), calc(3px * var(--ui-path-px, 1)); }
    .item.exclude { stroke-dasharray: calc(8px * var(--ui-path-px, 1)), calc(3px * var(--ui-path-px, 1)), calc(2px * var(--ui-path-px, 1)), calc(3px * var(--ui-path-px, 1)); }
    .hatch-bg { fill: color-mix(in srgb, var(--ui-color-danger) 10%, transparent); }
    .hatch-line { stroke: var(--ui-color-danger); stroke-width: calc(1.5px * var(--ui-path-px, 1)); opacity: .55; }
    .ink { fill: var(--ui-color-text-muted); pointer-events: none; }
    .ink.eraser { fill: color-mix(in srgb, var(--ui-color-danger) 22%, transparent); stroke: var(--ui-color-danger); stroke-width: calc(1px * var(--ui-path-px, 1));
      stroke-dasharray: calc(3px * var(--ui-path-px, 1)), calc(3px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; }
    .line-preview { stroke: var(--ui-color-primary); stroke-width: calc(1.25px * var(--ui-path-px, 1)); stroke-dasharray: calc(5px * var(--ui-path-px, 1)), calc(4px * var(--ui-path-px, 1)); opacity: .7; stroke-linecap: round;
      vector-effect: non-scaling-stroke; pointer-events: none; }
    .frame-box { fill: none; stroke: var(--ui-color-primary); stroke-width: calc(1.5px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; pointer-events: none; }
    .frame-stem, .arm { stroke: var(--ui-color-primary); stroke-width: calc(1.25px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; pointer-events: none; }
    .knob { fill: var(--ui-color-surface); stroke: var(--ui-color-primary); stroke-width: calc(1.75px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; cursor: grab; }
    .knob:hover { fill: color-mix(in srgb, var(--ui-color-primary) 35%, var(--ui-color-surface)); }
    .knob.rotate { fill: var(--ui-color-primary); }
    .hit { fill: transparent; stroke: none; cursor: grab; }
    .knob.point.on { fill: var(--ui-color-primary); }
    .knob.point.end { stroke-width: calc(2.5px * var(--ui-path-px, 1)); }
    .knob.handle { fill: var(--ui-color-primary); stroke: var(--ui-color-surface); }
    .outline { fill: none; stroke: var(--ui-color-primary); stroke-width: calc(1.5px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; pointer-events: none; }
    .seg-hit { fill: none; stroke: transparent; stroke-width: calc(18px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; cursor: copy; }
    .pen { pointer-events: none; }
    .pen-line { fill: none; stroke: var(--ui-color-primary); stroke-width: calc(1.75px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; }
    .rubber { fill: none; stroke: var(--ui-color-primary); stroke-width: calc(1.25px * var(--ui-path-px, 1)); stroke-dasharray: calc(4px * var(--ui-path-px, 1)), calc(4px * var(--ui-path-px, 1)); opacity: .8; vector-effect: non-scaling-stroke; }
    .knob.point.start { stroke-width: calc(2.5px * var(--ui-path-px, 1)); }
    .knob.point.closable { fill: var(--ui-color-primary); }
    .loupe { --ui-path-px: 1; position: absolute; display: block; pointer-events: none; border-radius: 50%; overflow: hidden;
      background: var(--ui-color-surface-subtle); box-shadow: 0 0 0 2px var(--ui-color-surface), 0 0 0 3px var(--ui-color-border-strong), var(--ui-shadow-3); }
    .loupe-brush, .loupe-brush-out, .loupe-dot { fill: none; vector-effect: non-scaling-stroke; }
    .loupe-brush-out { stroke: var(--ui-media-scrim); stroke-width: calc(3px * var(--ui-path-px, 1)); opacity: .5; }
    .loupe-brush { stroke: var(--ui-media-on-scrim); stroke-width: calc(1.25px * var(--ui-path-px, 1)); }
    .loupe-dot { fill: var(--ui-color-primary); stroke: var(--ui-media-on-scrim); stroke-width: calc(1px * var(--ui-path-px, 1)); }
    /* In place: nothing of its own but the lines, points and handles. */
    :host(.in-place) { position: absolute; inset: 0; background: none; z-index: 2; }
    :host(.in-place:focus-visible) { box-shadow: none; }
    .place-box { fill: none; stroke: none; pointer-events: none; }
    :host(.in-place:focus-visible) .place-box { stroke: var(--ui-color-border-focus); stroke-width: calc(1.5px * var(--ui-path-px, 1));
      stroke-dasharray: calc(4px * var(--ui-path-px, 1)), calc(4px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; }
    :host(.in-place) .item.bare:not(.cut) { fill: transparent; stroke: color-mix(in srgb, var(--ui-color-primary) 55%, transparent);
      stroke-width: calc(1.25px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; }
    :host(.in-place) .item.bare.cut { fill: transparent; }
    :host(.in-place[data-mode="objects"]) .item.bare:not(.cut):hover { stroke: var(--ui-color-primary); }
    .hit.body { cursor: move; }
    .marquee { fill: color-mix(in srgb, var(--ui-color-primary) 10%, transparent); stroke: var(--ui-color-primary); stroke-width: calc(1px * var(--ui-path-px, 1));
      stroke-dasharray: calc(4px * var(--ui-path-px, 1)), calc(3px * var(--ui-path-px, 1)); vector-effect: non-scaling-stroke; pointer-events: none; }
  `,
})
export class UiPathEditor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');

  readonly items = input.required<UiPathItem[]>();
  /** The artboard, in editor units. The view fits it on first layout and on `fit()`. */
  readonly width = input(100);
  readonly height = input(100);
  readonly mode = input<UiPathEditorMode>('objects');
  readonly selectedId = model<string | null>(null);
  /** The point being worked on (the last one touched). */
  readonly selectedPoint = model<UiPointRef | null>(null);
  /** Every selected point of the selected item; `selectedPoint` is among them. */
  readonly selectedPoints = model<UiPointRef[]>([]);
  readonly showArtboard = input(true);
  /** Keep proportions when scaling with the corner knobs (Shift does it once). */
  readonly lockAspect = input(false);
  readonly label = input('Shape editor');
  /** The brush for draw mode. */
  readonly brush = input<UiBrush>({ kind: 'pen', size: 4 });
  /** Paint for what's drawn here: ink as it goes down, and items the pen makes. */
  readonly fill = input<string | null>(null);
  /**
   * Whether a finger draws in draw mode. 'auto': until a pen is used — then fingers pan and zoom, and a
   * palm resting on the screen doesn't draw.
   */
  readonly fingerDraws = input<boolean | 'auto'>('auto');
  /** Hold at the end of a stroke to snap it to a shape. */
  readonly snapToShape = input(true);
  /** Handles move independently (what Alt does once) — for touch, where there's no Alt key. */
  readonly freeHandles = input(false);
  /**
   * In draw mode, every press after the first strokes straight from where the last stroke ended, as
   * Shift does: for touch screens, where there's no Shift key (a host shows it as a "straight line" button).
   */
  readonly straightLine = input(false);

  /**
   * While a finger paints in draw mode, show what's under it in a magnifier beside it (twice the
   * editor's zoom, with the brush's outline in the middle): up and to the left of the finger, flipping
   * to the other side near an edge. A mouse or pen doesn't hide the spot, so they never get one.
   */
  readonly loupe = input(true);

  /**
   * Edit in place: where the path is on the host's stage, in stage units, turned about its centre. The path's own units
   * (`width` × `height`) are laid over it at one scale, `box.w / width`, so give both the same proportions
   * (`width` = `box.w` and `height` = `box.h` is simplest). Null: the editor's own view. Keep it still during a gesture.
   */
  readonly box = input<UiBox | null>(null);
  /** In place: layout pixels per stage unit. */
  readonly scale = input(1);
  /** In place: screen pixels per stage unit, when the stage is itself drawn scaled. Defaults to `scale`. */
  readonly pointerScale = input<number | null>(null);
  /** Fill the items. Null: yes in the editor's own view, no in place, where the host draws the real object. */
  readonly paint = input<boolean | null>(null);

  /**
   * The items as a gesture has them now, on every move, for a host that draws the real object live. Null: the
   * gesture was dropped (a second finger, a cancelled touch), so go back to `items`.
   */
  readonly itemsPreview = output<UiPathItem[] | null>();
  /** A tap on nothing, in objects and points modes. */
  readonly emptyTap = output<{ clientX: number; clientY: number; pointerType: string }>();
  /** A finished edit: the whole list, for the host to keep (and undo). */
  readonly itemsChange = output<UiPathItem[]>();
  /** A point was tapped (not dragged) — hosts use it to pick ends to join. */
  readonly pointTap = output<UiPointRef>();
  /** A stroke was drawn in draw mode (the eraser's included). */
  readonly stroke = output<UiInkStroke>();
  /** A pen touched the surface for the first time — fingers stop drawing now (with `fingerDraws` 'auto'). */
  readonly penDetected = output<void>();

  private readonly seq = editorSeq++;
  protected readonly hatchId = `ui-path-hatch-${this.seq}`;
  /** What the loupe shows again, by reference. */
  protected readonly contentId = `ui-path-content-${this.seq}`;
  /** A finger painting: where it is on the surface (pixels) and in editor units. */
  private readonly loupeAt = signal<{ x: number; y: number; u: UiPathXY } | null>(null);
  protected readonly loupeView = computed(() => {
    const at = this.loupeAt();
    if (!at) return null;
    const { w, h } = this.hostSize();
    // Placed in screen px, then in this element's own.
    const v = this.visual();
    const place = uiLoupePlace(at.x * v, at.y * v, w * v, h * v);
    const side = place.size / (this.pxPerUnit() * UI_LOUPE_ZOOM);
    return {
      left: place.x / v - place.size / 2, top: place.y / v - place.size / 2, size: place.size, u: at.u,
      transform: this.box() ? `scale(${1 / v}) rotate(${this.box()!.rotate}deg)` : null,
      box: `${at.u.x - side / 2} ${at.u.y - side / 2} ${side} ${side}`,
      r: Math.max(this.brush().size / 2, this.px(1.5)), dot: this.px(1.5),
    };
  });
  private readonly draft = signal<UiPathItem[] | null>(null);
  protected readonly view = computed(() => this.draft() ?? this.items());

  private readonly hostSize = signal({ w: 0, h: 0 });
  private readonly zoom = signal(1);
  private readonly center = signal<UiPathXY>({ x: 50, y: 50 });
  protected readonly coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  /** Radius of a drawn point, in screen px: smaller in place, where it lies over the design. */
  protected readonly knob = computed(() => (this.inPlace() ? (this.coarse ? 6 : 4) : this.coarse ? 9 : 6));

  protected readonly inPlace = computed(() => this.box() !== null);
  protected readonly painted = computed(() => this.paint() ?? !this.inPlace());
  /** In place: how much bigger the stage is on screen than it is laid out. */
  protected readonly visual = computed(() => (this.inPlace() ? (this.pointerScale() ?? this.scale()) / (this.scale() || 1) || 1 : 1));
  /** In place: stage units per editor unit. */
  private readonly placeScale = computed(() => {
    const b = this.box();
    return b ? Math.max(1e-6, b.w / (this.width() || 1)) : 1;
  });
  /** In place: lays the editor's units over the box. */
  protected readonly placement = computed(() => {
    const b = this.box();
    if (!b) return null;
    const s = this.scale();
    const k = this.placeScale() * s;
    return `translate(${(b.x + b.w / 2) * s} ${(b.y + b.h / 2) * s}) rotate(${b.rotate}) scale(${k}) translate(${-this.width() / 2} ${-this.height() / 2})`;
  });

  /** Screen pixels per editor unit. */
  private readonly pxPerUnit = computed(() => {
    if (this.inPlace()) return Math.max(1e-6, this.placeScale() * ((this.pointerScale() ?? this.scale()) || 1));
    const { w, h } = this.hostSize();
    if (!w || !h) return 1;
    const fit = Math.min(w / (this.width() * 1.35), h / (this.height() * 1.35));
    return Math.max(0.01, fit * this.zoom());
  });

  protected readonly viewBox = computed(() => {
    if (this.inPlace()) return null;
    const { w, h } = this.hostSize();
    const p = this.pxPerUnit();
    const vw = (w || 1) / p;
    const vh = (h || 1) / p;
    const c = this.center();
    return `${c.x - vw / 2} ${c.y - vh / 2} ${vw} ${vh}`;
  });

  protected readonly selectedItem = computed(() => this.view().find((i) => i.id === this.selectedId()) ?? null);
  protected readonly selectedBox = computed(() => {
    const it = this.selectedItem();
    return it ? pathBounds(it.contours) : null;
  });
  /** In place: the selected item's frame, in editor units, laid out as ui-transform-box lays out its handles. */
  protected readonly placedFrame = computed(() => {
    const b = this.selectedBox();
    if (!b || !this.inPlace()) return null;
    const k = this.pxPerUnit();
    const l = uiHandleLayout(b.w * k, b.h * k, this.coarse, true);
    const area = (a: { left: number; top: number; width: number; height: number }) => ({ x: b.x + a.left / k, y: b.y + a.top / k, w: a.width / k, h: a.height / k });
    const at = (a: { left: number; top: number; dotX: number; dotY: number }) => ({ x: b.x + (a.left + a.dotX) / k, y: b.y + (a.top + a.dotY) / k });
    const small = l.bodyX > 0 || l.bodyY > 0;
    return {
      box: b,
      corners: l.handles.map((h) => ({ id: h.handle.id, ...at(h), hit: area(h) })),
      knob: { ...at(l.knob), hit: area(l.knob) },
      body: small ? { x: b.x - l.bodyX / k, y: b.y - l.bodyY / k, w: b.w + (2 * l.bodyX) / k, h: b.h + (2 * l.bodyY) / k } : null,
    };
  });
  private readonly selectedKeys = computed(() => new Set(this.selectedPoints().map((r) => `${r.contour}:${r.point}`)));

  /** Handles of the selected points (the most recent few, so a big selection stays readable). */
  protected readonly handles = computed(() => {
    const it = this.selectedItem();
    if (!it) return [];
    const out: { key: string; from: UiPathXY; at: UiPathXY }[] = [];
    for (const ref of this.selectedPoints().slice(-8)) {
      const p = it.contours[ref.contour]?.points[ref.point];
      if (!p) continue;
      if (p.in) out.push({ key: `${ref.contour}:${ref.point}:in`, from: p, at: p.in });
      if (p.out) out.push({ key: `${ref.contour}:${ref.point}:out`, from: p, at: p.out });
    }
    return out;
  });

  // Draw mode.
  protected readonly inkD = signal('');
  protected readonly inkEraser = signal(false);
  private ink: Ink | null = null;
  private inkFrame = 0;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private penSeen = false;
  /** Where the last stroke ended: a Shift-press strokes straight from here. */
  private readonly lineStart = signal<UiInkSample | null>(null);
  /** A stroke was reported and the host hasn't changed `items` since (its change keeps the point). */
  private strokePending = false;
  private lastItems: UiPathItem[] | null = null;
  protected readonly shift = signal(false);
  protected readonly lineHover = signal<UiPathXY | null>(null);
  /** While Shift is held (or `straightLine` is on) in draw mode: where the next press would stroke. */
  protected readonly linePreview = computed(() => {
    const from = this.lineStart();
    const to = this.lineHover();
    if (!from || !to || this.mode() !== 'draw' || this.inkD() || !(this.shift() || this.straightLine())) return null;
    return { from, to };
  });

  // Pen mode.
  protected readonly penPoints = signal<UiPathPoint[]>([]);
  /** An existing line being carried on, instead of a new item. */
  private penTarget: { itemId: string; contour: number } | null = null;
  protected readonly hover = signal<UiPathXY | null>(null);
  /** How many points the pen has placed on the path it's drawing (0 when it isn't drawing one). */
  readonly penCount = computed(() => this.penPoints().length);
  protected readonly penD = computed(() => pathD([{ closed: false, points: this.penPoints() }]));
  protected readonly closable = computed(() => {
    const pts = this.penPoints();
    const h = this.hover();
    return pts.length > 1 && !!h && this.near(h, pts[0]);
  });
  protected readonly rubberD = computed(() => {
    const pts = this.penPoints();
    const h = this.hover();
    const last = pts.at(-1);
    if (!last || !h) return null;
    const to = this.closable() ? pts[0] : h;
    const c1 = last.out ?? last;
    const c2 = this.closable() ? pts[0].in ?? pts[0] : to;
    return `M${last.x} ${last.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${to.x} ${to.y}`;
  });

  // Points mode.
  protected readonly marquee = signal<UiPathBounds | null>(null);
  private lastTap: { key: string; at: number } | null = null;
  private pressTimer: ReturnType<typeof setTimeout> | null = null;

  private drag: Drag | null = null;
  private readonly pointers = new Map<number, UiPathXY>();
  private pinch: { dist: number; zoom: number; world: UiPathXY } | null = null;

  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    // A new artboard is a new drawing: frame it (the host often sets the size just after creating this).
    effect(() => {
      this.width();
      this.height();
      untracked(() => this.fit());
    });
    // The point the host sets (or clears) is the selection, unless it's already part of it.
    effect(() => {
      const ref = this.selectedPoint();
      untracked(() => {
        if (!ref) {
          if (this.selectedPoints().length) this.selectedPoints.set([]);
        } else if (!this.selectedKeys().has(`${ref.contour}:${ref.point}`)) {
          this.selectedPoints.set([ref]);
        }
      });
    });
    // Leaving the pen finishes the path it was drawing; leaving draw mode drops a stroke in progress.
    effect(() => {
      const mode = this.mode();
      untracked(() => {
        if (mode !== 'pen' && this.penPoints().length) this.finishPen(false);
        if (mode !== 'draw') this.dropInk();
        this.marquee.set(null);
        this.lineStart.set(null);
      });
    });
    // Another brush forgets where the last stroke ended (its size or softness don't).
    let kind: string | null = null;
    effect(() => {
      const next = this.brush().kind;
      untracked(() => {
        if (kind !== null && kind !== next) this.lineStart.set(null);
        kind = next;
      });
    });
    // The host keeping a stroke changes `items`, and so does tidying the items it has (a stroke's outline
    // swapped in a moment later, an erase): both keep the point. Any other change that adds or removes
    // items (an undo, a redo, Clear) forgets it.
    effect(() => {
      const items = this.items();
      untracked(() => {
        const prev = this.lastItems;
        this.lastItems = items;
        if (!prev || sameItems(prev, items)) return;
        if (this.strokePending) this.strokePending = false;
        else if (!sameIds(prev, items)) this.lineStart.set(null);
      });
    });
    afterNextRender(() => {
      const el = this.host.nativeElement;
      // Layout size, not the on-screen rect: opened inside a dialog that scales in, the rect is the
      // mid-animation size, and a transform finishing doesn't fire the observer to correct it.
      const measure = () => this.hostSize.set({ w: el.clientWidth, h: el.clientHeight });
      measure();
      this.fit();
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      this.destroyRef.onDestroy(() => ro.disconnect());
    });
    this.destroyRef.onDestroy(() => {
      this.clearHold();
      this.clearPress();
      cancelAnimationFrame(this.inkFrame);
    });
  }

  /** Frames the artboard and everything drawn, whichever reaches further. */
  fit(): void {
    const W = this.width();
    const H = this.height();
    const drawn = pathBounds(this.items().flatMap((i) => i.contours));
    const x0 = Math.min(0, drawn?.x ?? 0);
    const y0 = Math.min(0, drawn?.y ?? 0);
    const x1 = Math.max(W, drawn ? drawn.x + drawn.w : W);
    const y1 = Math.max(H, drawn ? drawn.y + drawn.h : H);
    const { w, h } = this.hostSize();
    const base = w && h ? Math.min(w / (W * 1.35), h / (H * 1.35)) : 1;
    const want = w && h ? Math.min(w / ((x1 - x0) * 1.35), h / ((y1 - y0) * 1.35)) : 1;
    this.zoom.set(Math.min(20, Math.max(0.2, want / base)));
    this.center.set({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
  }

  /** Forgets where the last stroke ended, so the next Shift-press starts a new stroke there. */
  clearLineStart(): void {
    this.lineStart.set(null);
  }

  /** Zooms by a factor about the middle of the view. */
  zoomBy(factor: number): void {
    this.zoom.update((z) => Math.min(20, Math.max(0.2, z * factor)));
  }

  /** Selects every point of the selected item. */
  selectAllPoints(): void {
    const it = this.selectedItem();
    if (!it) return;
    const all = allPoints(it.contours);
    this.selectedPoints.set(all);
    this.selectedPoint.set(all.at(-1) ?? null);
  }

  /**
   * Ends the path the pen is drawing: as a closed shape, or an open line. A new path becomes a new item
   * (selected); a line that was being carried on is replaced.
   */
  finishPen(closed: boolean): void {
    const pts = this.penPoints();
    const target = this.penTarget;
    this.penPoints.set([]);
    this.penTarget = null;
    this.hover.set(null);
    if (pts.length < 2) return;
    const contour: UiPathContour = { closed: closed && pts.length > 1, points: pts };
    const items = this.items();
    const owner = target ? items.find((i) => i.id === target.itemId) : null;
    if (owner && target) {
      const contours = owner.contours.map((c, i) => (i === target.contour ? contour : c));
      this.itemsChange.emit(items.map((i) => (i === owner ? { ...i, contours } : i)));
      return;
    }
    const item: UiPathItem = { id: `path${Date.now().toString(36)}${itemSeq++}`, contours: [contour], fill: this.fill() };
    this.itemsChange.emit([...items, item]);
    this.selectedId.set(item.id);
    this.selectedPoint.set(null);
  }

  /** Takes back the pen's last point (Backspace does the same). */
  undoPenPoint(): void {
    this.penPoints.update((pts) => pts.slice(0, -1));
  }

  /** Throws away the path the pen is drawing. */
  cancelPen(): void {
    this.penPoints.set([]);
    this.penTarget = null;
  }

  protected op(item: UiPathItem) {
    return itemOp(item);
  }

  /** In place, an item that is filled shows its own fill. */
  protected placedFill(item: UiPathItem): string | null {
    if (!this.inPlace() || !this.painted()) return null;
    return itemOp(item) === 'cut' ? `url(#${this.hatchId})` : item.fill || null;
  }

  protected d(item: UiPathItem): string {
    return pathD(item.contours);
  }

  protected segD(c: UiPathContour, s: number): string {
    return segmentPathD(c, s);
  }

  protected segments(c: UiPathContour): number[] {
    return Array.from({ length: segmentCount(c) }, (_, i) => i);
  }

  /** Screen pixels as editor units, for sizes that should look the same at any zoom. */
  protected px(n: number): number {
    return n / this.pxPerUnit();
  }

  protected isSelected(contour: number, point: number): boolean {
    return this.selectedKeys().has(`${contour}:${point}`);
  }

  protected corners(b: UiPathBounds) {
    return [
      { id: 'nw', x: b.x, y: b.y }, { id: 'ne', x: b.x + b.w, y: b.y },
      { id: 'se', x: b.x + b.w, y: b.y + b.h }, { id: 'sw', x: b.x, y: b.y + b.h },
    ];
  }

  private toUnits(clientX: number, clientY: number, center = this.center(), pxPerUnit = this.pxPerUnit()): UiPathXY {
    const r = this.host.nativeElement.getBoundingClientRect();
    const b = this.box();
    if (b) {
      // Screen → stage → the box's own axes → the path's units.
      const s = (this.pointerScale() ?? this.scale()) || 1;
      const dx = (clientX - r.left) / s - (b.x + b.w / 2);
      const dy = (clientY - r.top) / s - (b.y + b.h / 2);
      const a = (b.rotate * Math.PI) / 180;
      const k = this.placeScale();
      return {
        x: (dx * Math.cos(a) + dy * Math.sin(a)) / k + this.width() / 2,
        y: (-dx * Math.sin(a) + dy * Math.cos(a)) / k + this.height() / 2,
      };
    }
    return {
      x: center.x + (clientX - (r.left + r.width / 2)) / pxPerUnit,
      y: center.y + (clientY - (r.top + r.height / 2)) / pxPerUnit,
    };
  }

  /** Within a finger's reach of a point, on screen. */
  private near(a: UiPathXY, b: UiPathXY): boolean {
    return Math.hypot(a.x - b.x, a.y - b.y) * this.pxPerUnit() < (this.inPlace() ? (this.coarse ? 22 : 10) : this.knob() * 2.2);
  }

  // ----- Pointer --------------------------------------------------------------------------------------

  protected down(e: PointerEvent): void {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const mode = this.mode();
    if (mode === 'draw' && e.pointerType === 'pen' && !this.penSeen) {
      this.penSeen = true;
      this.penDetected.emit();
    }
    // A pen is drawing: anything else touching the screen is a hand resting on it.
    if (this.ink?.pen && e.pointerType === 'touch') return;

    this.host.nativeElement.focus({ preventScroll: true });
    this.svg().nativeElement.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.pointers.size === 2 && this.inPlace()) {
      // The host's canvas zooms: let go of what the first finger was doing, the point the pen just placed included.
      if (this.drag?.gesture.kind === 'anchor' && this.drag.gesture.placed) this.undoPenPoint();
      this.dropGesture();
      return;
    }
    if (this.pointers.size === 2) {
      // A second finger: whatever the first one was doing becomes a pinch.
      this.dropGesture();
      const [a, b] = [...this.pointers.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this.pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: this.zoom(), world: this.toUnits(mid.x, mid.y) };
      return;
    }
    if (this.pointers.size > 2) return;

    const units = this.toUnits(e.clientX, e.clientY);
    let gesture: Gesture;
    if (mode === 'draw') gesture = this.fingerNavigates(e) ? { kind: 'empty' } : { kind: 'ink' };
    else if (mode === 'pen') gesture = this.penDown(units, e);
    else gesture = this.editDown(e, units);

    this.drag = {
      gesture, pointerId: e.pointerId, pointerType: e.pointerType,
      startClient: { x: e.clientX, y: e.clientY }, startUnits: units, startCenter: this.center(),
      origin: this.items(), moved: false, pressed: false,
    };
    if (gesture.kind === 'ink') {
      this.startInk(e, units);
      if (e.pointerType === 'touch' && this.loupe()) this.showLoupe(e);
    }
    if (gesture.kind === 'point' && e.pointerType !== 'mouse') {
      // Long press adds the point to the selection (or takes it out) — the touch version of Shift-click.
      this.pressTimer = setTimeout(() => this.longPressPoint(), LONG_PRESS_MS);
    }
    e.preventDefault();
  }

  /** Lets go of the gesture in progress, telling a host that was following it. */
  private dropGesture(): void {
    const followed = this.draft() !== null;
    this.drag = null;
    this.draft.set(null);
    this.dropInk();
    this.marquee.set(null);
    this.clearPress();
    if (followed) this.itemsPreview.emit(null);
  }

  private fingerNavigates(e: PointerEvent): boolean {
    if (e.pointerType !== 'touch') return false;
    const setting = this.fingerDraws();
    return setting === 'auto' ? this.penSeen : !setting;
  }

  /** What a press means in objects and points modes. */
  private editDown(e: PointerEvent, units: UiPathXY): Gesture {
    const target = (e.target as Element).closest('[data-point],[data-handle],[data-corner],[data-rotate],[data-seg],[data-item]');
    const selected = this.selectedItem();
    const mode = this.mode();
    // In place, points can sit closer together on screen than a fingertip: the nearest one is meant, not the top one.
    const near = this.inPlace() && mode === 'points' && selected ? this.nearestKnob(selected, units) : null;
    const pointKey = near ? near.point : target?.getAttribute('data-point');
    const handleKey = near ? near.handle : target?.getAttribute('data-handle');

    if (pointKey && selected) {
      const [contour, point] = pointKey.split(':').map(Number);
      const ref = { contour, point };
      const before = this.selectedPoints();
      const inSelection = this.selectedKeys().has(`${contour}:${point}`);
      if (e.altKey) return { kind: 'convert', ref, itemId: selected.id };
      if (e.shiftKey) {
        // Shift-click: add it (or take it out) and carry on dragging the whole selection.
        const next = inSelection ? before.filter((r) => r.contour !== contour || r.point !== point) : [...before, ref];
        this.selectedPoints.set(next);
        this.selectedPoint.set(inSelection ? next.at(-1) ?? null : ref);
        return { kind: 'point', ref, itemId: selected.id, group: next, before, select: 'keep' };
      }
      if (inSelection) {
        this.selectedPoint.set(ref);
        return { kind: 'point', ref, itemId: selected.id, group: before, before, select: 'keep' };
      }
      // A plain press on another point selects just it — once it's clear this isn't a long press.
      return { kind: 'point', ref, itemId: selected.id, group: [ref], before, select: 'single' };
    }
    if (handleKey && selected) {
      const [contour, point, side] = handleKey.split(':');
      const ref = { contour: Number(contour), point: Number(point) };
      this.selectedPoint.set(ref);
      return { kind: 'handle', ref, side: side as 'in' | 'out', itemId: selected.id };
    }
    if (target?.hasAttribute('data-corner') && selected && this.selectedBox()) {
      return { kind: 'corner', corner: target.getAttribute('data-corner') as 'nw', itemId: selected.id, box: this.selectedBox()! };
    }
    if (target?.hasAttribute('data-rotate') && selected && this.selectedBox()) {
      return { kind: 'rotate', itemId: selected.id, box: this.selectedBox()! };
    }
    if (target?.hasAttribute('data-seg') && selected) {
      const [contour, segment] = target.getAttribute('data-seg')!.split(':').map(Number);
      return { kind: 'segment', itemId: selected.id, contour, segment };
    }
    if (target?.hasAttribute('data-item')) {
      const id = target.getAttribute('data-item')!;
      if (id !== this.selectedId()) {
        this.selectedId.set(id);
        this.selectedPoint.set(null);
      }
      if (mode === 'objects') return { kind: 'item', itemId: id };
    }
    // Empty space: a mouse or pen draws a selection box over points; a finger pans.
    const inside = !!target?.hasAttribute('data-item');
    if (mode === 'points' && e.pointerType !== 'touch') return { kind: 'marquee', additive: e.shiftKey, inside };
    return { kind: 'empty', inside };
  }

  /** The point or curve handle nearest to a press, within a finger's (or a mouse's) reach on screen. */
  private nearestKnob(item: UiPathItem, at: UiPathXY): { point: string | null; handle: string | null } | null {
    let best = this.px(this.coarse ? 22 : 10);
    let found: { point: string | null; handle: string | null } | null = null;
    const consider = (p: UiPathXY, hit: { point: string | null; handle: string | null }) => {
      const dist = Math.hypot(p.x - at.x, p.y - at.y);
      if (dist < best) { best = dist; found = hit; }
    };
    item.contours.forEach((c, ci) => c.points.forEach((p, pi) => consider(p, { point: `${ci}:${pi}`, handle: null })));
    for (const h of this.handles()) consider(h.at, { point: null, handle: h.key });
    return found;
  }

  protected move(e: PointerEvent): void {
    if (e.shiftKey !== this.shift()) this.shift.set(e.shiftKey);
    if (!this.pointers.has(e.pointerId)) {
      // Hovering (a mouse, or a pen above the screen): the pen shows where the next segment would go.
      if (this.mode() === 'pen' && e.pointerType !== 'touch') this.hover.set(this.constrained(this.toUnits(e.clientX, e.clientY), e));
      if (this.mode() === 'draw' && e.pointerType !== 'touch') this.lineHover.set(this.toUnits(e.clientX, e.clientY));
      return;
    }
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      this.zoom.set(Math.min(20, Math.max(0.2, (this.pinch.zoom * dist) / this.pinch.dist)));
      // Keep the spot that was between the fingers between them.
      const p = this.pxPerUnit();
      const r = this.host.nativeElement.getBoundingClientRect();
      this.center.set({
        x: this.pinch.world.x - (mid.x - (r.left + r.width / 2)) / p,
        y: this.pinch.world.y - (mid.y - (r.top + r.height / 2)) / p,
      });
      return;
    }

    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    const g = d.gesture;
    if (g.kind === 'ink') {
      const events = e.getCoalescedEvents?.() ?? [];
      for (const ev of events.length ? events : [e]) this.addInk(ev);
      if (this.loupeAt()) this.showLoupe(e);
      return;
    }
    if (!d.moved) {
      const slop = d.pointerType === 'touch' ? 6 : 3;
      if (Math.hypot(e.clientX - d.startClient.x, e.clientY - d.startClient.y) < slop) return;
      d.moved = true;
      this.clearPress();
      if (d.pressed) return;
      if (g.kind === 'point' && g.select === 'single') {
        this.selectedPoints.set([g.ref]);
        this.selectedPoint.set(g.ref);
      }
    }
    if (d.pressed) return;
    if (g.kind === 'empty' || g.kind === 'segment') {
      if (this.inPlace()) return;
      const p = this.pxPerUnit();
      this.center.set({ x: d.startCenter.x - (e.clientX - d.startClient.x) / p, y: d.startCenter.y - (e.clientY - d.startClient.y) / p });
      return;
    }
    const u = this.toUnits(e.clientX, e.clientY);
    if (g.kind === 'marquee') {
      const a = d.startUnits;
      this.marquee.set({ x: Math.min(a.x, u.x), y: Math.min(a.y, u.y), w: Math.abs(u.x - a.x), h: Math.abs(u.y - a.y) });
      return;
    }
    if (g.kind === 'anchor') {
      this.dragAnchor(g, u, e);
      return;
    }
    const draft = d.origin.map((item) => (item.id === g.itemId ? { ...item, contours: this.apply(g, item.contours, d, u, e) } : item));
    this.draft.set(draft);
    this.itemsPreview.emit(draft);
  }

  private apply(g: Gesture, contours: UiPathContour[], d: Drag, u: UiPathXY, e: PointerEvent): UiPathContour[] {
    switch (g.kind) {
      case 'point': {
        let dx = u.x - d.startUnits.x;
        let dy = u.y - d.startUnits.y;
        if (e.shiftKey) [dx, dy] = snapAngle(dx, dy);
        return movePoints(contours, g.group, dx, dy);
      }
      case 'handle': {
        const p = contours[g.ref.contour]?.points[g.ref.point];
        if (!p) return contours;
        let to = u;
        if (e.shiftKey) {
          const [dx, dy] = snapAngle(u.x - p.x, u.y - p.y);
          to = { x: p.x + dx, y: p.y + dy };
        }
        return moveHandle(contours, g.ref, g.side, to, e.altKey || this.freeHandles());
      }
      case 'convert': {
        const p = contours[g.ref.contour]?.points[g.ref.point];
        if (!p) return contours;
        let to = u;
        if (e.shiftKey) {
          const [dx, dy] = snapAngle(u.x - p.x, u.y - p.y);
          to = { x: p.x + dx, y: p.y + dy };
        }
        return pullHandles(contours, g.ref, to);
      }
      case 'item': {
        let dx = u.x - d.startUnits.x;
        let dy = u.y - d.startUnits.y;
        if (e.shiftKey) [dx, dy] = snapAngle(dx, dy);
        return translateContours(contours, dx, dy);
      }
      case 'corner': {
        const b = g.box;
        const ox = g.corner.includes('w') ? b.x + b.w : b.x;
        const oy = g.corner.includes('n') ? b.y + b.h : b.y;
        const fx = g.corner.includes('w') ? b.x : b.x + b.w;
        const fy = g.corner.includes('n') ? b.y : b.y + b.h;
        let sx = Math.abs(fx - ox) < 1e-6 ? 1 : (u.x - ox) / (fx - ox);
        let sy = Math.abs(fy - oy) < 1e-6 ? 1 : (u.y - oy) / (fy - oy);
        if (this.lockAspect() || e.shiftKey) {
          const s = Math.max(Math.abs(sx), Math.abs(sy));
          sx = Math.sign(sx || 1) * s;
          sy = Math.sign(sy || 1) * s;
        }
        return scaleContours(contours, ox, oy, sx, sy);
      }
      case 'rotate': {
        const cx = g.box.x + g.box.w / 2;
        const cy = g.box.y + g.box.h / 2;
        const a0 = Math.atan2(d.startUnits.y - cy, d.startUnits.x - cx);
        const a1 = Math.atan2(u.y - cy, u.x - cx);
        let deg = ((a1 - a0) * 180) / Math.PI;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        else for (const r of [-180, -90, 0, 90, 180]) if (Math.abs(deg - r) < 3) deg = r;
        return rotateContours(contours, cx, cy, deg);
      }
      default:
        return contours;
    }
  }

  protected up(e: PointerEvent): void {
    if (!this.pointers.delete(e.pointerId)) return;
    this.clearPress();
    if (this.pinch) {
      if (this.pointers.size < 2) this.pinch = null;
      return;
    }
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this.drag = null;
    const g = d.gesture;
    if (g.kind === 'ink') {
      this.addInk(e);
      this.finishInk();
      return;
    }
    if (g.kind === 'anchor') {
      if (g.closing) this.finishPen(true);
      else if (g.last && !d.moved) this.finishPen(false);
      return;
    }
    if (g.kind === 'marquee') {
      this.finishMarquee(g.additive);
      if (d.moved) return;
    }
    const draft = this.draft();
    this.draft.set(null);
    if (d.pressed) return;
    if (d.moved) {
      if (draft) this.itemsChange.emit(draft);
      return;
    }
    if (g.kind === 'point') {
      if (g.select === 'single') {
        this.selectedPoints.set([g.ref]);
        this.selectedPoint.set(g.ref);
      }
      // A second tap on the same point switches it between corner and curve.
      const key = `${g.itemId}:${g.ref.contour}:${g.ref.point}`;
      const now = performance.now();
      if (this.lastTap?.key === key && now - this.lastTap.at < DOUBLE_TAP_MS) {
        this.lastTap = null;
        const item = this.items().find((i) => i.id === g.itemId);
        if (item) this.itemsChange.emit(this.items().map((i) => (i === item ? { ...i, contours: toggleSmooth(i.contours, g.ref) } : i)));
        return;
      }
      this.lastTap = { key, at: now };
      this.pointTap.emit(g.ref);
    } else if (g.kind === 'segment') {
      const item = this.items().find((i) => i.id === g.itemId);
      if (!item) return;
      const near = nearestOnPath(item.contours, d.startUnits);
      if (!near) return;
      const result = insertPoint(item.contours, near.contour, near.segment, near.t);
      this.itemsChange.emit(this.items().map((i) => (i.id === item.id ? { ...i, contours: result.contours } : i)));
      this.selectedPoints.set([result.point]);
      this.selectedPoint.set(result.point);
    } else if (g.kind === 'empty' || g.kind === 'marquee') {
      if (this.mode() === 'points') this.selectedPoint.set(null);
      else if (this.mode() === 'objects') this.selectedId.set(null);
      if (!g.inside && (this.mode() === 'points' || this.mode() === 'objects')) this.emptyTap.emit({ clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType });
    }
  }

  protected cancel(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    this.pinch = null;
    if (this.drag?.pointerId === e.pointerId || !this.pointers.size) this.dropGesture();
  }

  protected wheel(e: WheelEvent): void {
    // In place the view is the host's.
    if (this.inPlace()) return;
    // A plain wheel belongs to the page: zooming on it traps the scroll of anyone passing over the editor.
    // A trackpad pinch arrives as a wheel with ctrlKey set.
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const world = this.toUnits(e.clientX, e.clientY);
    const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
    this.zoom.update((z) => Math.min(20, Math.max(0.2, z * factor)));
    const p = this.pxPerUnit();
    const r = this.host.nativeElement.getBoundingClientRect();
    this.center.set({ x: world.x - (e.clientX - (r.left + r.width / 2)) / p, y: world.y - (e.clientY - (r.top + r.height / 2)) / p });
  }

  // ----- Points ---------------------------------------------------------------------------------------

  private longPressPoint(): void {
    this.pressTimer = null;
    const d = this.drag;
    if (!d || d.moved || d.gesture.kind !== 'point') return;
    const g = d.gesture;
    d.pressed = true;
    const key = `${g.ref.contour}:${g.ref.point}`;
    const had = g.before.some((r) => `${r.contour}:${r.point}` === key);
    const next = had ? g.before.filter((r) => `${r.contour}:${r.point}` !== key) : [...g.before, g.ref];
    this.selectedPoints.set(next);
    this.selectedPoint.set(had ? next.at(-1) ?? null : g.ref);
    navigator.vibrate?.(12);
  }

  private clearPress(): void {
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.pressTimer = null;
  }

  private finishMarquee(additive: boolean): void {
    const m = this.marquee();
    this.marquee.set(null);
    if (!m || (m.w < 1e-6 && m.h < 1e-6)) return;
    const inside = (p: UiPathXY) => p.x >= m.x && p.x <= m.x + m.w && p.y >= m.y && p.y <= m.y + m.h;
    const hits = (item: UiPathItem) => allPoints(item.contours).filter((r) => inside(item.contours[r.contour].points[r.point]));
    // The selected item first; otherwise whichever item the box caught points of.
    let item = this.selectedItem();
    let refs = item ? hits(item) : [];
    if (!refs.length) {
      for (const other of [...this.items()].reverse()) {
        const h = hits(other);
        if (h.length) { item = other; refs = h; break; }
      }
    }
    if (!item || !refs.length) {
      if (!additive) this.selectedPoint.set(null);
      return;
    }
    if (item.id !== this.selectedId()) {
      this.selectedId.set(item.id);
      additive = false;
    }
    const base = additive ? this.selectedPoints() : [];
    const seen = new Set(base.map((r) => `${r.contour}:${r.point}`));
    const next = [...base, ...refs.filter((r) => !seen.has(`${r.contour}:${r.point}`))];
    this.selectedPoints.set(next);
    this.selectedPoint.set(next.at(-1) ?? null);
  }

  // ----- Pen ------------------------------------------------------------------------------------------

  private penDown(at: UiPathXY, e: PointerEvent): Gesture {
    const pts = this.penPoints();
    const u = this.constrained(at, e);
    if (pts.length > 1 && this.near(at, pts[0])) return { kind: 'anchor', index: 0, closing: true, last: false };
    if (pts.length && this.near(at, pts.at(-1)!)) return { kind: 'anchor', index: pts.length - 1, closing: false, last: true };
    if (!pts.length) {
      // Starting on a loose end of the selected item carries that line on.
      const item = this.items().find((i) => i.id === this.selectedId());
      const found = item?.contours.findIndex((c) => !c.closed && c.points.length > 1 && (this.near(at, c.points[0]) || this.near(at, c.points.at(-1)!))) ?? -1;
      if (item && found >= 0) {
        const c = item.contours[found];
        const fromStart = this.near(at, c.points[0]);
        this.penPoints.set(fromStart ? [...c.points].reverse().map((p) => ({ ...p, in: p.out ?? null, out: p.in ?? null })) : [...c.points]);
        this.penTarget = { itemId: item.id, contour: found };
        return { kind: 'anchor', index: c.points.length - 1, closing: false, last: false };
      }
    }
    this.penPoints.set([...pts, { x: u.x, y: u.y }]);
    this.hover.set(null);
    return { kind: 'anchor', index: pts.length, closing: false, last: false, placed: true };
  }

  /** Dragging after placing a point pulls curve handles out of it, in line (Alt: the outgoing one only). */
  private dragAnchor(g: { index: number; closing: boolean; last: boolean }, u: UiPathXY, e: PointerEvent): void {
    this.penPoints.update((pts) => pts.map((p, i) => {
      if (i !== g.index) return p;
      let to = u;
      if (e.shiftKey) {
        const [dx, dy] = snapAngle(u.x - p.x, u.y - p.y);
        to = { x: p.x + dx, y: p.y + dy };
      }
      const mirrored = { x: 2 * p.x - to.x, y: 2 * p.y - to.y };
      if (g.closing) return { ...p, in: mirrored, out: e.altKey ? p.out ?? null : to };
      if (g.last) return { ...p, out: to };
      return { ...p, out: to, in: e.altKey && p.in ? p.in : mirrored };
    }));
  }

  /** With Shift, the next point keeps to 45° steps from the last. */
  private constrained(u: UiPathXY, e: { shiftKey: boolean }): UiPathXY {
    const last = this.penPoints().at(-1);
    if (!e.shiftKey || !last) return u;
    const [dx, dy] = snapAngle(u.x - last.x, u.y - last.y);
    return { x: last.x + dx, y: last.y + dy };
  }

  // ----- Ink ------------------------------------------------------------------------------------------

  private startInk(e: PointerEvent, u: UiPathXY): void {
    const brush = this.brush();
    const pen = e.pointerType === 'pen';
    const sample: UiInkSample = { x: u.x, y: u.y, pressure: pen ? e.pressure || 0.5 : simulatedPressure(brush.kind, 0.5, 0, brush.size) };
    // Shift (or `straightLine`) with a remembered point: a straight stroke from there to here.
    const from = this.lineStart();
    const straight = !!from && (e.shiftKey || this.straightLine());
    const samples = straight && from ? lineSamples(from, sample, brush, pen, Math.max(this.px(1.5), brush.size * 0.5)) : [sample];
    const radii: number[] = [];
    const parts: string[] = [];
    let along = 0;
    samples.forEach((s, i) => {
      if (i) along += Math.hypot(s.x - samples[i - 1].x, s.y - samples[i - 1].y);
      const r = inkRadiusAt(s, along, brush);
      parts.push(pieceD(i ? inkPiece(samples[i - 1], radii[i - 1], s, r, brush) : inkPiece(s, r, null, 0, brush)));
      radii.push(r);
    });
    this.ink = {
      brush, samples, radii, along, parts,
      raw: samples.at(-1)!, snapped: null, holdFrom: { x: e.clientX, y: e.clientY }, pen, straight,
    };
    this.inkEraser.set(brush.kind === 'eraser');
    this.armHold();
    this.paintInk();
  }

  private addInk(e: PointerEvent): void {
    const ink = this.ink;
    if (!ink || ink.snapped) return;
    const brush = ink.brush;
    const u = this.toUnits(e.clientX, e.clientY);
    const last = ink.samples.at(-1)!;
    // Steady the line: each sample moves only part of the way to the pointer.
    const k = 1 - brushSteadiness(brush.kind);
    const at = { x: last.x + (u.x - last.x) * k, y: last.y + (u.y - last.y) * k };
    const dist = Math.hypot(at.x - last.x, at.y - last.y);
    const pressure = ink.pen ? e.pressure || last.pressure : simulatedPressure(brush.kind, last.pressure, dist, brush.size);
    ink.raw = { x: u.x, y: u.y, pressure };
    if (Math.hypot(e.clientX - ink.holdFrom.x, e.clientY - ink.holdFrom.y) > 5) {
      ink.holdFrom = { x: e.clientX, y: e.clientY };
      this.armHold();
    }
    // Closer than a quarter of the nib (or a couple of pixels) adds nothing but work.
    if (dist < Math.max(this.px(1.5), brush.size * 0.25)) return;
    const sample: UiInkSample = { x: at.x, y: at.y, pressure };
    ink.along += dist;
    const r = inkRadiusAt(sample, ink.along, brush);
    ink.parts.push(pieceD(inkPiece(last, ink.radii.at(-1)!, sample, r, brush)));
    ink.samples.push(sample);
    ink.radii.push(r);
    this.paintInk();
  }

  private finishInk(): void {
    const ink = this.ink;
    this.ink = null;
    this.loupeAt.set(null);
    this.clearHold();
    cancelAnimationFrame(this.inkFrame);
    this.inkD.set('');
    if (!ink) return;
    let samples = ink.snapped ? this.snappedSamples(ink) : [...ink.samples];
    if (!ink.snapped) {
      // Finish where the pointer actually lifted, not where the steadied line had got to.
      const last = samples.at(-1)!;
      if (Math.hypot(ink.raw.x - last.x, ink.raw.y - last.y) > ink.brush.size * 0.1) samples = [...samples, ink.raw];
    }
    this.stroke.emit({ samples, brush: ink.brush, pieces: inkArea(samples, ink.brush), shape: ink.snapped });
    // The next Shift-press strokes straight from where this one ended.
    this.lineStart.set(samples.at(-1)!);
    this.strokePending = true;
  }

  private showLoupe(e: { clientX: number; clientY: number }): void {
    const r = this.host.nativeElement.getBoundingClientRect();
    const v = this.visual();
    this.loupeAt.set({ x: (e.clientX - r.left) / v, y: (e.clientY - r.top) / v, u: this.toUnits(e.clientX, e.clientY) });
  }

  private dropInk(): void {
    this.ink = null;
    this.loupeAt.set(null);
    this.clearHold();
    cancelAnimationFrame(this.inkFrame);
    this.inkD.set('');
  }

  private paintInk(): void {
    cancelAnimationFrame(this.inkFrame);
    this.inkFrame = requestAnimationFrame(() => this.inkD.set(this.ink ? this.ink.parts.join('') : ''));
  }

  private armHold(): void {
    this.clearHold();
    if (!this.snapToShape() || this.brush().kind === 'eraser') return;
    this.holdTimer = setTimeout(() => this.snapInk(), HOLD_TO_SNAP_MS);
  }

  private clearHold(): void {
    if (this.holdTimer) clearTimeout(this.holdTimer);
    this.holdTimer = null;
  }

  /** Held still: if the stroke looks like a shape, it becomes that shape. */
  private snapInk(): void {
    this.holdTimer = null;
    const ink = this.ink;
    if (!ink || ink.snapped || ink.straight || ink.samples.length < 4) return;
    const shape = recognizeShape([...ink.samples, ink.raw]);
    if (!shape) return;
    ink.snapped = shape;
    this.inkD.set(inkArea(this.snappedSamples(ink), ink.brush).map(pieceD).join(''));
    navigator.vibrate?.(12);
  }

  private snappedSamples(ink: Ink): UiInkSample[] {
    const pressure = ink.samples.reduce((s, p) => s + p.pressure, 0) / ink.samples.length;
    return shapeSamples(ink.snapped!, pressure, Math.max(this.px(2), ink.brush.size * 0.3));
  }

  // ----- Keyboard -------------------------------------------------------------------------------------

  protected onKeyUp(e: KeyboardEvent): void {
    if (e.key === 'Shift') this.shift.set(false);
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.key === 'Shift') this.shift.set(true);
    if (this.mode() === 'pen' && this.penPoints().length) {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        this.finishPen(false);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        this.undoPenPoint();
      }
      return;
    }
    // `]` / `[` step the selection through the items, Escape clears it: without them a keyboard user
    // could never select anything, and every key below needs a selection.
    if ((e.key === ']' || e.key === '[') && (this.mode() === 'objects' || this.mode() === 'points')) {
      const list = this.items();
      if (!list.length) return;
      e.preventDefault();
      const at = list.findIndex((i) => i.id === this.selectedId());
      const next = at < 0 ? (e.key === ']' ? 0 : list.length - 1) : (at + (e.key === ']' ? 1 : -1) + list.length) % list.length;
      this.selectedId.set(list[next].id);
      this.selectedPoint.set(null);
      this.selectedPoints.set([]);
      return;
    }
    if (e.key === 'Escape' && this.selectedId() !== null) {
      e.preventDefault();
      // Points first, then the item: one Escape per level, like leaving a group in a drawing app.
      if (this.selectedPoints().length) { this.selectedPoint.set(null); this.selectedPoints.set([]); return; }
      this.selectedId.set(null);
      this.selectedPoint.set(null);
      this.selectedPoints.set([]);
      return;
    }
    const item = this.selectedItem();
    if (!item) return;
    const refs = this.selectedPoints();
    const pointsMode = this.mode() === 'points' && refs.length > 0;
    if ((e.key === 'Delete' || e.key === 'Backspace') && pointsMode) {
      e.preventDefault();
      const next = deletePoints(item.contours, refs);
      this.selectedPoint.set(null);
      this.itemsChange.emit(this.items().map((i) => (i.id === item.id ? { ...i, contours: next } : i)));
      return;
    }
    if (e.key === 'a' && (e.ctrlKey || e.metaKey) && this.mode() === 'points') {
      e.preventDefault();
      this.selectAllPoints();
      return;
    }
    const step = e.shiftKey ? 10 : 1;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    const next = pointsMode ? movePoints(item.contours, refs, m[0], m[1]) : translateContours(item.contours, m[0], m[1]);
    this.itemsChange.emit(this.items().map((i) => (i.id === item.id ? { ...i, contours: next } : i)));
  }
}

/** The same items, in the same order (a host handing over a fresh array of them changes nothing). */
function sameItems(a: readonly UiPathItem[], b: readonly UiPathItem[]): boolean {
  return a === b || (a.length === b.length && a.every((item, i) => item === b[i]));
}

/** The same items by id, in the same order, though some may have been reshaped. */
function sameIds(a: readonly UiPathItem[], b: readonly UiPathItem[]): boolean {
  return a.length === b.length && a.every((item, i) => item.id === b[i].id);
}

/**
 * The samples of a straight stroke from `from` to `to`, about `spacing` apart. A pen's pressure runs
 * evenly from one end's to the other's; a mouse or finger gets the pressure of a steady stroke.
 */
function lineSamples(from: UiInkSample, to: UiInkSample, brush: UiBrush, pen: boolean, spacing: number): UiInkSample[] {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const n = Math.max(1, Math.min(256, Math.ceil(len / Math.max(1e-6, spacing))));
  const out: UiInkSample[] = [{ x: from.x, y: from.y, pressure: from.pressure }];
  let pressure = from.pressure;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    pressure = pen ? from.pressure + (to.pressure - from.pressure) * t : simulatedPressure(brush.kind, pressure, len / n, brush.size);
    out.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, pressure });
  }
  return out;
}

/** Keeps a movement to the nearest 45° direction, the way Shift does in drawing apps. */
function snapAngle(dx: number, dy: number): [number, number] {
  const len = Math.hypot(dx, dy);
  if (!len) return [0, 0];
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  // Project onto the direction, so the pointer's distance along it is kept.
  const along = dx * Math.cos(a) + dy * Math.sin(a);
  return [Math.cos(a) * along, Math.sin(a) * along];
}
