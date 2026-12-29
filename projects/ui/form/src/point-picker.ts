import { booleanAttribute, Component, computed, input, model, output, signal } from '@angular/core';
import { HugeiconsIconComponent, type IconSvgObject } from '@hugeicons/angular';
import { injectUiStrings, uiFormatString } from '@zouriel/ui';

/** A point on a `ui-point-picker`. `x` and `y` are fractions of the picture, 0 to 1. */
export interface UiPickerPoint {
  id: string;
  x: number;
  y: number;
  /** The handle's accessible name. */
  label: string;
  /** Shown in the handle instead of its number. */
  icon?: IconSvgObject;
}

/** How far the pointer must travel (px) before pressing a handle counts as dragging it. */
const SLOP = 3;
const STEPS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const clamp = (n: number) => Math.min(1, Math.max(0, n));

interface Drag { id: string; pointerId: number; downX: number; downY: number; grabX: number; grabY: number; from: UiPickerPoint; moved: boolean }

/**
 * `ui-point-picker` — places points on a picture. Each point is a round handle: drag it, tap the picture
 * to move the active one there, or focus it and use the arrow keys (0.01, with Shift 0.05). A drag that
 * starts on a handle never scrolls the page; a swipe on the picture still does.
 */
@Component({
  selector: 'ui-point-picker',
  imports: [HugeiconsIconComponent],
  template: `
    <!-- The keyboard way to move a point is its handle; the picture's click is a pointer shortcut. -->
    <div class="frame" [class.disabled]="disabled()" [style.--ui-point-ratio]="shape()"
      [style.max-width.px]="maxHeight() ? maxHeight()! * shape() : null" (click)="place($event)">
      <img [src]="src()" [alt]="alt()" draggable="false" (load)="loaded($event)" />
      @if (path() && points().length > 1) {
        <svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <polyline class="casing" vector-effect="non-scaling-stroke" [attr.points]="line()" />
          <polyline class="line" vector-effect="non-scaling-stroke" [attr.points]="line()" />
        </svg>
      }
      @for (p of points(); track p.id; let i = $index) {
        <button type="button" class="handle" role="slider" [class.active]="active() === p.id" [disabled]="disabled()"
          [style.left.%]="p.x * 100" [style.top.%]="p.y * 100"
          [attr.aria-label]="p.label" [attr.aria-current]="active() === p.id ? 'true' : null"
          aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="percent(p.x)" [attr.aria-valuetext]="position(p)"
          (click)="activate(p.id)" (keydown)="keyDown($event, p.id)" (keyup)="keyUp($event)" (blur)="endKeys()"
          (pointerdown)="pointerDown($event, p.id)" (pointermove)="pointerMove($event)"
          (pointerup)="pointerEnd($event)" (pointercancel)="pointerEnd($event)" (lostpointercapture)="pointerEnd($event)">
          <span class="dot" aria-hidden="true">
            @if (p.icon; as icon) { <hugeicons-icon [icon]="icon" [size]="16" [strokeWidth]="2" /> } @else { {{ i + 1 }} }
          </span>
        </button>
      }
    </div>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .frame { position: relative; width: 100%; aspect-ratio: var(--ui-point-ratio); margin-inline: auto; border-radius: var(--ui-radius); cursor: crosshair;
      user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
    .frame.disabled { cursor: default; }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
    .path { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
    .path polyline { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .casing { stroke: var(--ui-color-surface-raised); stroke-width: 4px; }
    .line { stroke: var(--ui-color-primary); stroke-width: 2px; }
    /* The button is the 44px touch target; the dot inside is what shows. */
    .handle { position: absolute; z-index: 1; display: flex; align-items: center; justify-content: center; padding: 0;
      width: var(--ui-size-touch); height: var(--ui-size-touch); border: 0; border-radius: 50%; background: none;
      transform: translate(-50%, -50%); cursor: grab; touch-action: none; outline: none; font: inherit; }
    .handle.active { z-index: 2; }
    .handle:active:not(:disabled) { cursor: grabbing; }
    .handle:disabled { cursor: default; touch-action: auto; }
    /* A dark edge inside a light ring (or the reverse), so it reads over any picture. */
    .dot { display: flex; align-items: center; justify-content: center; box-sizing: border-box;
      width: var(--ui-size-md); height: var(--ui-size-md); border-radius: 50%;
      background: var(--ui-color-surface-raised); color: var(--ui-color-text); border: 2px solid var(--ui-color-text-muted);
      box-shadow: 0 0 0 2px var(--ui-color-surface-raised), var(--ui-shadow-2);
      font-size: var(--ui-font-size-sm); font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1; }
    .dot hugeicons-icon { color: inherit; display: flex; }
    .handle.active .dot { background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); border-color: var(--ui-color-primary-contrast);
      box-shadow: 0 0 0 2px var(--ui-color-primary), var(--ui-shadow-2); }
    .handle:focus-visible .dot { box-shadow: var(--ui-focus-ring), var(--ui-shadow-2); }
    /* Flat and muted, but still solid, so the path doesn't show through the number. */
    .handle:disabled .dot { background: var(--ui-color-surface-raised); color: var(--ui-color-text-muted); border-color: var(--ui-color-border);
      box-shadow: 0 0 0 2px var(--ui-color-surface-raised), var(--ui-shadow-2); }
  `,
})
export class UiPointPicker {
  /** The picture. */
  src = input.required<string>();
  alt = input('');
  /** Width / height of the frame; the picture covers it. Default: the picture's own (4/3 until it loads). */
  ratio = input<number | undefined>(undefined);
  /** Most height in px; the frame narrows to keep its ratio. */
  maxHeight = input<number | undefined>(undefined);
  /** Two-way. Emits while dragging. */
  points = model<UiPickerPoint[]>([]);
  /** Two-way. Id of the point a tap on the picture moves. */
  active = model<string | null>(null);
  disabled = input(false, { transform: booleanAttribute });
  /** A thin line joining the points in order. */
  path = input(false, { transform: booleanAttribute });
  /** Once when a drag, tap or key press that moved a point ends. */
  committed = output<UiPickerPoint[]>();

  protected readonly strings = injectUiStrings();
  private readonly natural = signal<{ src: string; ratio: number } | null>(null);
  private drag: Drag | null = null;
  private keyFrom: UiPickerPoint | null = null;

  protected readonly shape = computed(() => {
    const given = this.ratio();
    if (given && given > 0) return given;
    const n = this.natural();
    return n && n.src === this.src() ? n.ratio : 4 / 3;
  });
  protected readonly line = computed(() => this.points().map((p) => `${p.x * 100},${p.y * 100}`).join(' '));

  protected percent(v: number): number { return Math.round(v * 100); }
  protected position(p: UiPickerPoint): string {
    return uiFormatString(this.strings.pointPosition, { x: this.percent(p.x), y: this.percent(p.y) });
  }

  protected loaded(e: Event): void {
    const img = e.target as HTMLImageElement;
    if (img.naturalWidth && img.naturalHeight) this.natural.set({ src: this.src(), ratio: img.naturalWidth / img.naturalHeight });
  }

  protected activate(id: string): void {
    if (!this.disabled() && this.active() !== id) this.active.set(id);
  }

  /** A click (a tap that didn't turn into a scroll) on the picture moves the active point there. */
  protected place(e: MouseEvent): void {
    if (this.disabled() || (e.target as Element).closest('.handle')) return;
    const from = this.find(this.active());
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (!from || !box.width || !box.height) return;
    this.move(from.id, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
    this.commit(from);
  }

  protected pointerDown(e: PointerEvent, id: string): void {
    const p = this.find(id);
    if (!p || this.disabled() || this.drag || e.button !== 0) return;
    // preventDefault stops text selection and, with it, the focus a press would give.
    e.preventDefault();
    const handle = e.currentTarget as HTMLElement;
    handle.focus({ preventScroll: true });
    handle.setPointerCapture?.(e.pointerId);
    this.activate(p.id);
    const box = handle.parentElement!.getBoundingClientRect();
    this.drag = {
      id: p.id, pointerId: e.pointerId, downX: e.clientX, downY: e.clientY, from: p, moved: false,
      grabX: e.clientX - box.left - p.x * box.width, grabY: e.clientY - box.top - p.y * box.height,
    };
  }

  protected pointerMove(e: PointerEvent): void {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    if (this.disabled()) { this.endDrag(); return; }
    if (!d.moved && Math.hypot(e.clientX - d.downX, e.clientY - d.downY) < SLOP) return;
    d.moved = true;
    const box = (e.currentTarget as HTMLElement).parentElement!.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.move(d.id, (e.clientX - box.left - d.grabX) / box.width, (e.clientY - box.top - d.grabY) / box.height);
  }

  protected pointerEnd(e: PointerEvent): void {
    if (this.drag?.pointerId === e.pointerId) this.endDrag();
  }

  private endDrag(): void {
    const d = this.drag;
    this.drag = null;
    if (d) this.commit(d.from);
  }

  protected keyDown(e: KeyboardEvent, id: string): void {
    const step = STEPS[e.key];
    // Read from the model, not the template: two presses can arrive before the view redraws.
    const p = this.find(id);
    if (!p || !step || this.disabled() || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    this.activate(p.id);
    if (this.keyFrom?.id !== p.id) { this.endKeys(); this.keyFrom = p; }
    const by = e.shiftKey ? 0.05 : 0.01;
    // Rounded so repeated steps don't gather floating point dust.
    const to = (v: number, d: number) => d ? Math.round((v + d * by) * 10000) / 10000 : v;
    this.move(p.id, to(p.x, step[0]), to(p.y, step[1]));
  }

  protected keyUp(e: KeyboardEvent): void {
    if (STEPS[e.key]) this.endKeys();
  }

  protected endKeys(): void {
    const from = this.keyFrom;
    this.keyFrom = null;
    if (from) this.commit(from);
  }

  private find(id: string | null): UiPickerPoint | undefined {
    return this.points().find((p) => p.id === id);
  }

  private move(id: string, x: number, y: number): void {
    const nx = clamp(x), ny = clamp(y);
    const at = this.find(id);
    if (!at || (at.x === nx && at.y === ny)) return;
    this.points.set(this.points().map((p) => (p.id === id ? { ...p, x: nx, y: ny } : p)));
  }

  private commit(from: UiPickerPoint): void {
    const now = this.find(from.id);
    if (now && (now.x !== from.x || now.y !== from.y)) this.committed.emit(this.points());
  }
}
