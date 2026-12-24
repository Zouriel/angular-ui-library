import { isPlatformBrowser } from '@angular/common';
import {
  Component, DestroyRef, ElementRef, booleanAttribute, PLATFORM_ID, afterNextRender, computed, effect, inject, input, model, output, signal,
} from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon';
import Cancel01Icon from '@hugeicons/core-free-icons/Cancel01Icon';
import { UI_CONFIG, injectUiStrings, type UiGlassStrength } from '@zouriel/ui';
import { UiIconButton } from '@zouriel/ui/button';
import { UiResizeHandle } from './resize-handle';

let panelSeq = 0;

/**
 * `ui-floating-panel` — a raised surface floating over the bottom (or top) of its positioned parent:
 * the details card over a map, a summary over a list.
 *
 * Non-modal: it takes no focus and blocks nothing outside its own box, so the content around it
 * stays usable (a map still pans and zooms beside it). It sits 16px in from the parent's edges
 * (plus the device's safe-area insets), up to `--ui-floating-panel-width` (480px) wide and centred,
 * so it fits a 390px phone with a 16px gutter. Name it with `ariaLabel` and it is a region screen
 * readers can jump to. The parent needs `position: relative` (or any positioning).
 *
 *   <div class="map-wrap"><ui-map … /><ui-floating-panel ariaLabel="Nurse">…</ui-floating-panel></div>
 *
 * `(coverChange)` reports how much of the parent's edge it covers, in px (its gutter plus its
 * height), whenever that changes: feed it to a map's `insets` so the map centres below a status
 * card at the top.
 *
 * `glass` (0.41.2) is the same see-through surface as `ui-bottom-sheet`'s `glass`, with the same
 * `glassStrength` (0.41.3): `'clear'` (the default) lets a map in the theme's brightness plainly show
 * through, `'frosted'` is the near-opaque surface that stays AA over anything; solid where
 * `backdrop-filter` is missing or under reduced transparency or more contrast.
 *
 * As an editor's panel over a canvas (0.132.0): `placement` also takes `'left'` and `'right'`; `heading` gives it a header, with
 * `closable` and `collapsible` buttons and a place for your own (`[panel-actions]`), or your own content instead of the title
 * (`[panel-title]`); the content scrolls under it, above an optional `[panel-footer]`. `resizable` puts a handle on the edge that faces
 * the canvas and `size` is what it sets. `stretch` fills the edge it is on; `insets` keeps room for what else is there.
 * It keeps nothing itself: `size` and `collapsed` are yours to store.
 *
 *   <ui-floating-panel placement="right" heading="Properties" closable resizable stretch [(size)]="width" (closed)="open.set(false)">…</ui-floating-panel>
 */
@Component({
  selector: 'ui-floating-panel',
  imports: [HugeiconsIconComponent, UiIconButton, UiResizeHandle],
  host: {
    class: 'ui-floating-panel',
    '[attr.data-placement]': 'placement()',
    '[class.glass]': 'glass()',
    '[class.frosted]': "glass() && glassStrength() === 'frosted'",
    '[class.no-radius]': '!radius()',
    '[class.framed]': 'framed()',
    '[class.stretch]': 'stretch()',
    '[class.flush]': 'flush()',
    '[class.collapsed]': 'folded()',
    '[attr.role]': "ariaLabel() || heading() ? 'region' : null",
    '[attr.aria-label]': 'ariaLabel() || heading() || null',
    '[style.width.px]': 'side() ? size() : null',
    '[style.height.px]': 'side() || folded() ? null : size()',
    '[style.--_fp-margin]': "margin() === null ? null : margin() + 'px'",
    '[style.--_fp-top.px]': 'insets().top || null',
    '[style.--_fp-right.px]': 'insets().right || null',
    '[style.--_fp-bottom.px]': 'insets().bottom || null',
    '[style.--_fp-left.px]': 'insets().left || null',
    '[style.--ui-floating-panel-inset-end.px]': 'insetEnd() || null',
  },
  template: `
    @if (header()) {
      <div class="head">
        <div class="title"><ng-content select="[panel-title]"><h2 class="heading">{{ heading() }}</h2></ng-content></div>
        <ng-content select="[panel-actions]" />
        @if (collapsible()) {
          <ui-icon-button class="fold" size="sm" [label]="collapsed() ? strings.expand : strings.collapse" (click)="collapsed.set(!collapsed())">
            <hugeicons-icon [icon]="icons.fold" [size]="16" [strokeWidth]="1.8" />
          </ui-icon-button>
        }
        @if (closable()) {
          <ui-icon-button class="close" size="sm" [label]="strings.close" (click)="closed.emit()">
            <hugeicons-icon [icon]="icons.close" [size]="16" [strokeWidth]="1.8" />
          </ui-icon-button>
        }
      </div>
    }
    <div class="content" [id]="contentId" [attr.hidden]="folded() ? '' : null"><ng-content /></div>
    <div class="foot" [attr.hidden]="folded() ? '' : null"><ng-content select="[panel-footer]" /></div>
    @if (resizable() && !folded()) {
      <ui-resize-handle class="grip" [edge]="innerEdge()" [size]="size() ?? natural()" [min]="minSize()" [max]="limit()"
        (sizeChange)="size.set($event)" (resizeEnd)="resizeEnd.emit($event)" />
    }
  `,
  styles: `
    :host {
      --_fp-margin: var(--ui-space-4); --_fp-top: 0px; --_fp-right: 0px; --_fp-bottom: 0px; --_fp-left: 0px; --_fp-end: var(--_fp-right);
      position: absolute; z-index: 1;
      left: calc(var(--_fp-margin) + var(--_fp-left) + env(safe-area-inset-left, 0px));
      right: calc(var(--_fp-margin) + var(--_fp-right) + env(safe-area-inset-right, 0px));
      /* insetEnd (0.44.0): room kept free at the inline end, for a top-end fab beside it. */
      inset-inline-end: calc(var(--_fp-margin) + var(--_fp-end) + max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + var(--ui-floating-panel-inset-end, 0px));
      bottom: calc(var(--_fp-margin) + var(--_fp-bottom) + env(safe-area-inset-bottom, 0px));
      margin-inline: auto; max-width: var(--ui-floating-panel-width, 480px); box-sizing: border-box;
      max-height: calc(100% - 2 * var(--_fp-margin) - var(--_fp-top) - var(--_fp-bottom)); overflow: auto; overscroll-behavior: contain;
      padding: var(--ui-space-4);
      background: var(--ui-color-surface-raised); color: var(--ui-color-text);
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg);
      box-shadow: var(--ui-shadow-3);
      font-family: var(--ui-font-default); line-height: 1.4;
      animation: ui-floating-panel-in var(--ui-motion-base) var(--ui-ease-decelerate) both;
    }
    :host([data-placement="top"]) {
      bottom: auto;
      top: calc(var(--_fp-margin) + var(--_fp-top) + env(safe-area-inset-top, 0px));
      animation-name: ui-floating-panel-in-top;
    }
    :host(:dir(rtl)) { --_fp-end: var(--_fp-left); }
    .content { display: contents; }
    .content[hidden], .foot[hidden], .foot:empty { display: none; }
    :host([data-placement="left"]), :host([data-placement="right"]) {
      inset: auto; top: calc(var(--_fp-margin) + var(--_fp-top) + env(safe-area-inset-top, 0px)); margin: 0;
      width: var(--ui-floating-panel-width, 300px); max-width: calc(100% - 2 * var(--_fp-margin) - var(--_fp-left) - var(--_fp-right));
    }
    :host([data-placement="left"]) { left: calc(var(--_fp-margin) + var(--_fp-left) + env(safe-area-inset-left, 0px)); animation-name: ui-floating-panel-in-left; }
    :host([data-placement="right"]) { right: calc(var(--_fp-margin) + var(--_fp-right) + env(safe-area-inset-right, 0px)); animation-name: ui-floating-panel-in-right; }
    :host(.stretch) { max-width: none; }
    :host(.stretch:is([data-placement="left"], [data-placement="right"])) { max-width: calc(100% - 2 * var(--_fp-margin) - var(--_fp-left) - var(--_fp-right)); }
    :host(.stretch:is([data-placement="left"], [data-placement="right"]):not(.collapsed)) { bottom: calc(var(--_fp-margin) + var(--_fp-bottom) + env(safe-area-inset-bottom, 0px)); }
    /* An editor's panel: a header that stays, the content scrolling under it. */
    :host(.framed) { display: flex; flex-direction: column; padding: 0; overflow: visible; box-shadow: var(--ui-shadow-2); }
    :host(.framed) .content { display: block; flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain; box-sizing: border-box; padding: var(--ui-space-4);
      border-radius: inherit; }
    :host(.framed) .content[hidden] { display: none; }
    :host(.framed.flush) .content, :host(.framed.flush) .head + .content { padding: 0; }
    :host(.flush) .head { padding-inline-start: var(--ui-space-3); }
    :host(.framed) .head + .content { padding-top: var(--ui-space-1); border-start-start-radius: 0; border-start-end-radius: 0; }
    .head { flex: none; display: flex; align-items: center; gap: var(--ui-space-1); min-height: 44px; box-sizing: border-box;
      padding-inline: var(--ui-space-4) var(--ui-space-2); }
    .title { flex: 1; min-width: 0; }
    .heading { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 600 var(--ui-font-size-md)/1.35 var(--ui-font-default);
      letter-spacing: 0; color: var(--ui-color-text); }
    .fold ::ng-deep svg { transition: transform var(--ui-motion-fast) var(--ui-ease-standard); }
    :host(.collapsed) .fold ::ng-deep svg { transform: rotate(-90deg); }
    @media (pointer: coarse) { .fold, .close { min-width: var(--ui-size-touch); justify-content: center; } }
    .foot { flex: none; padding: var(--ui-space-3) var(--ui-space-4); border-top: 1px solid var(--ui-color-border); }
    .grip { position: absolute; }
    .grip[data-edge="left"], .grip[data-edge="right"] { top: 0; bottom: 0; }
    .grip[data-edge="top"], .grip[data-edge="bottom"] { left: 0; right: 0; }
    .grip[data-edge="left"] { left: -4px; } .grip[data-edge="right"] { right: -4px; }
    .grip[data-edge="top"] { top: -4px; } .grip[data-edge="bottom"] { bottom: -4px; }
    @media (pointer: fine) {
      .grip { opacity: 0; transition: opacity var(--ui-motion-fast) var(--ui-ease-standard); }
      .grip:hover, .grip:focus-visible, .grip:active { opacity: 1; }
    }
    /* glass: the see-through recipe of ui-bottom-sheet's glass, so a status card over a map matches
       the sheet (see tokens.css). Clear by default (0.41.3): the map shows through; frosted holds AA
       over any backdrop. Solid when it can't be either. */
    :host(.glass) {
      background: var(--ui-glass-clear-bg); border-color: var(--ui-glass-border); box-shadow: var(--ui-glass-highlight), var(--ui-shadow-3);
      -webkit-backdrop-filter: var(--ui-glass-clear-filter); backdrop-filter: var(--ui-glass-clear-filter);
    }
    :host(.glass.frosted) {
      background: var(--ui-glass-sheet-bg);
      -webkit-backdrop-filter: var(--ui-glass-sheet-filter); backdrop-filter: var(--ui-glass-sheet-filter);
    }
    @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      :host(.glass), :host(.glass.frosted) { background: var(--ui-color-surface-raised); }
    }
    @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
      :host(.glass), :host(.glass.frosted) { background: var(--ui-color-surface-raised); -webkit-backdrop-filter: none; backdrop-filter: none; }
    }
    :host(.no-radius) { border-radius: 0; }
    @keyframes ui-floating-panel-in { from { opacity: 0; transform: translateY(8px); } }
    @keyframes ui-floating-panel-in-top { from { opacity: 0; transform: translateY(-8px); } }
    @keyframes ui-floating-panel-in-left { from { opacity: 0; transform: translateX(-8px); } }
    @keyframes ui-floating-panel-in-right { from { opacity: 0; transform: translateX(8px); } }
    @media (prefers-reduced-motion: reduce) {
      :host, :host([data-placement]) { animation-name: ui-fade-in; }
      .fold ::ng-deep svg { transition: none; }
    }
  `,
})
export class UiFloatingPanel {
  private config = inject(UI_CONFIG);
  protected readonly strings = injectUiStrings();
  protected readonly icons = { fold: ArrowDown01Icon, close: Cancel01Icon };
  protected readonly contentId = `ui-floating-panel-${++panelSeq}`;
  /** The edge of the parent it floats over. */
  placement = input<'bottom' | 'top' | 'left' | 'right'>('bottom');
  /** A header with this title, which also names the panel (0.132.0). */
  heading = input<string | undefined>(undefined);
  /** A close button in the header; the app hides the panel on `closed` (0.132.0). */
  closable = input(false, { transform: booleanAttribute });
  /** A button in the header that folds the panel to its header (0.132.0). */
  collapsible = input(false, { transform: booleanAttribute });
  collapsed = model(false);
  /** A handle on the edge that faces the content, for the pointer and the arrow keys (0.132.0). */
  resizable = input(false, { transform: booleanAttribute });
  /** Its width at a side, its height at the top or bottom, in px; null: as it comes (0.132.0). */
  size = model<number | null>(null);
  minSize = input(200);
  maxSize = input(640);
  /** Px between it and the parent's edges; null: 16 (0.132.0). */
  margin = input<number | null>(null);
  /** Px kept free inside the parent's edges on top of the margin: a top bar, a rail, another panel (0.132.0). */
  insets = input<{ top?: number; right?: number; bottom?: number; left?: number }>({});
  /** As long as the edge it is on: the full height at a side, the full width at the top or bottom (0.132.0). */
  stretch = input(false, { transform: booleanAttribute });
  /** Content edge to edge, for `ui-panel-section`s and lists that have their own padding (0.132.0). */
  flush = input(false, { transform: booleanAttribute });
  /** The close button was pressed. */
  readonly closed = output<void>();
  /** Once, when a resize ends: the size to remember. */
  readonly resizeEnd = output<number>();
  /** Names it as a region for screen readers. */
  ariaLabel = input<string | undefined>(undefined);
  /** See-through surface over a map, as ui-bottom-sheet's glass (0.41.2). */
  glass = input(this.config.glass, { transform: booleanAttribute });
  /**
   * How see-through `glass` is (0.41.3), as ui-bottom-sheet's: `'clear'` (default) for a map in the
   * theme's brightness, which plainly shows through; `'frosted'` for anything else (AA over any backdrop).
   */
  glassStrength = input<UiGlassStrength>('clear');
  radius = input<boolean>(this.config.radius);
  /** Px kept free at the inline end (the right; the left in RTL) on top of the gutter (0.44.0): a top-end fab beside it. */
  insetEnd = input(0);

  protected readonly side = computed(() => this.placement() === 'left' || this.placement() === 'right');
  protected readonly header = computed(() => !!this.heading() || this.closable() || this.collapsible());
  /** Laid out as an editor's panel rather than as a plain card. */
  protected readonly framed = computed(() => this.header() || this.resizable() || this.side());
  protected readonly folded = computed(() => this.collapsible() && this.collapsed());
  protected readonly innerEdge = computed(() => ({ left: 'right', right: 'left', top: 'bottom', bottom: 'top' } as const)[this.placement()]);
  /** Its size as laid out, for a resize that starts before `size` is set. */
  protected readonly natural = signal(240);
  private readonly parentSize = signal<{ w: number; h: number } | null>(null);
  /** The largest it can be: never more than the parent has room for. */
  protected readonly limit = computed(() => {
    const p = this.parentSize();
    const i = this.insets();
    if (!p) return this.maxSize();
    const room = this.side() ? p.w - (i.left ?? 0) - (i.right ?? 0) : p.h - (i.top ?? 0) - (i.bottom ?? 0);
    return Math.max(this.minSize(), Math.min(this.maxSize(), room - 2 * (this.margin() ?? 16)));
  });

  /** Px of the parent's edge (per `placement`) it covers: its gutter plus its height, or its width at a side. */
  readonly coverChange = output<number>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private last = -1;
  private destroyed = false;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => (this.destroyed = true));
    afterNextRender(() => {
      const ro = new ResizeObserver(() => this.measure());
      ro.observe(this.el);
      const parent = this.el.offsetParent;
      if (parent) {
        const room = new ResizeObserver(() => {
          this.parentSize.set({ w: parent.clientWidth, h: parent.clientHeight });
          this.measure();
        });
        room.observe(parent);
        destroy.onDestroy(() => room.disconnect());
      }
      destroy.onDestroy(() => ro.disconnect());
      this.measure();
    });
    // The other edge's gutter is read once the placement has been applied.
    effect(() => {
      this.placement();
      this.margin();
      this.insets();
      this.stretch();
      queueMicrotask(() => this.measure());
    });
  }

  /** Its height plus the gap between it and the parent's edge, from layout (the entry slide's transform doesn't count). */
  private measure(): void {
    if (this.destroyed) return;
    const el = this.el;
    const size = this.side() ? el.offsetWidth : el.offsetHeight;
    if (size && !this.folded()) this.natural.set(size);
    const parent = el.offsetParent as HTMLElement | null;
    const gap = !parent ? 0 : {
      top: () => el.offsetTop,
      left: () => el.offsetLeft,
      bottom: () => parent.clientHeight - el.offsetTop - size,
      right: () => parent.clientWidth - el.offsetLeft - size,
    }[this.placement()]();
    const cover = size ? Math.round(size + Math.max(0, gap)) : 0;
    if (cover === this.last) return;
    this.last = cover;
    this.coverChange.emit(cover);
  }
}
