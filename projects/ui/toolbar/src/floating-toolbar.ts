import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { CdkConnectedOverlay, CdkOverlayOrigin, type ConnectedPosition } from '@angular/cdk/overlay';
import {
  Component, DestroyRef, Directive, ElementRef, PLATFORM_ID, TemplateRef, afterNextRender, computed, contentChildren, effect, inject, input, signal, untracked, viewChild,
} from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import MoreHorizontalIcon from '@hugeicons/core-free-icons/MoreHorizontalIcon';
import { injectUiStrings } from '@zouriel/ui';
import { UiIconButton } from '@zouriel/ui/button';
import { UI_TOOLTIP_POSITION } from '@zouriel/ui/overlay';
import { type UiToolbarRect, type UiToolbarSide, uiFitCount, uiPlaceToolbar } from './place';
import { UiRovingFocus } from './roving';

/** Between controls, and what a group's divider takes (a 1px line, 3px each side, and one more gap). */
const GAP = 2;
const DIVIDER = 9;
/** Inside the bar's edge, each side: 4px and the border. */
const EDGE = 5;
/** The smallest cell across the bar, and along it for a finger. */
const CELL = 32;
const TOUCH = 44;
/** After `quiet` ends, before the bar comes back. */
const SETTLE_MS = 120;

type Size = { w: number; h: number };

/**
 * `*uiToolbarItem="'Bold'"`: one control of a `ui-floating-toolbar`. The text names it in the More menu, where it is
 * drawn when the bar has no room for it. It is created again there, so keep its state in your component.
 */
@Directive({ selector: '[uiToolbarItem]' })
export class UiToolbarItem {
  readonly label = input.required<string>({ alias: 'uiToolbarItem' });
  /** Starts a new group: a divider before it. */
  readonly group = input(false, { alias: 'uiToolbarItemGroup' });
  /** Leave the More menu open after a press on it (pickers, sliders, steppers). */
  readonly keepOpen = input(false, { alias: 'uiToolbarItemKeepOpen' });
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Reports its element's size as it changes, without reading layout. */
@Directive({ selector: '[uiToolbarCell]' })
export class UiToolbarCell {
  readonly item = input.required<UiToolbarItem>({ alias: 'uiToolbarCell' });

  constructor() {
    const bar = inject(UiFloatingToolbar);
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(DestroyRef).onDestroy(() => bar.unwatch(el));
    afterNextRender(() => bar.watch(el, this.item()));
  }
}

/**
 * `ui-floating-toolbar`: a small bar of controls beside something on a canvas, such as the selected object.
 * Put it in a positioned container that isn't itself scaled, and give it `anchor`, the object's bounds in that
 * container's px, and `avoid`, the frame the design is drawn in. It stands beside that frame, level with the object,
 * when there is room (as a column, unless `orientation` says otherwise); else above the object, or below it, or beside
 * it; and covers it only when there is nowhere else (see {@link uiPlaceToolbar}).
 *
 * Give it its controls as `*uiToolbarItem` templates. What doesn't fit goes under a More button, with its label.
 *
 * It follows its anchor with a transform and never reads layout to do so. For a drag at the screen's frame rate, call
 * `moveTo(rect)`, which skips change detection too; or set `quiet` and it is out of the way until the drag ends.
 *
 * Keyboard: one Tab stop, then the arrow keys, Home and End between the buttons. Controls that use the arrows themselves (a text
 * field, a slider, a radio group) keep a Tab stop of their own.
 */
@Component({
  selector: 'ui-floating-toolbar',
  // Beside a column, away from what it belongs to: a tooltip above would cover the button before.
  providers: [{ provide: UI_TOOLTIP_POSITION, useFactory: () => { const bar = inject(UiFloatingToolbar); return () => (bar.vertical() ? (bar.side() === 'left' ? 'left' : 'right') : null); } }],
  imports: [NgTemplateOutlet, CdkOverlayOrigin, CdkConnectedOverlay, HugeiconsIconComponent, UiIconButton, UiToolbarCell],
  host: {
    class: 'ui-floating-toolbar',
    role: 'toolbar',
    '[attr.aria-label]': 'label()',
    '[class.shown]': 'shown()',
    '[class.quiet]': 'quiet() || settling()',
    '[class.vertical]': 'vertical()',
    '[attr.aria-orientation]': 'vertical() ? "vertical" : "horizontal"',
    '[attr.data-side]': 'side()',
    '(keydown)': 'onKey($event)',
    '(focusin)': 'roving.focused($event.target)',
  },
  template: `
    @for (item of visible(); track item) {
      @if (item.group() && !$first) { <span class="divider" aria-hidden="true"></span> }
      <span class="cell"><span class="in" [uiToolbarCell]="item"><ng-container [ngTemplateOutlet]="item.template" /></span></span>
    }
    @if (hidden().length) {
      <span class="cell more" cdkOverlayOrigin #origin="cdkOverlayOrigin">
        <ui-icon-button #moreButton [label]="moreText()" (click)="open.set(!open())">
          <hugeicons-icon [icon]="moreIcon" [size]="16" [strokeWidth]="1.8" />
        </ui-icon-button>
      </span>
      <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="open() && shown() && !quiet()"
        [cdkConnectedOverlayPositions]="vertical() ? columnPositions : positions" [cdkConnectedOverlayPush]="true" [cdkConnectedOverlayViewportMargin]="8"
        (overlayOutsideClick)="outside($event)" (attach)="focusPanel()" (detach)="open.set(false)">
        <div #panel class="ui-toolbar-more" role="dialog" [attr.aria-label]="moreText()" (keydown.escape)="escape($event)">
          @for (item of hidden(); track item) {
            @if (item.group() && !$first) { <span class="line" aria-hidden="true"></span> }
            <div class="row" [class.named]="says(control, item.label())" (click)="pressed($event, item)">
              <span class="control" #control><ng-container [ngTemplateOutlet]="item.template" /></span>
              <!-- The control has its own name; this is the same words to look at, and more to press. -->
              <span class="name" aria-hidden="true" (click)="forward($event, control)">{{ item.label() }}</span>
            </div>
          }
        </div>
      </ng-template>
    }
  `,
  styles: `
    :host { position: absolute; left: 0; top: 0; z-index: 3; box-sizing: border-box; display: flex; align-items: center; gap: 2px; width: max-content;
      padding: var(--ui-space-1); background: var(--ui-color-surface-raised); color: var(--ui-color-text);
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-2);
      font-family: var(--ui-font-default); font-size: var(--ui-font-size-sm); white-space: nowrap;
      opacity: 0; visibility: hidden; will-change: transform; }
    :host(.shown) { opacity: 1; visibility: visible; transition: opacity var(--ui-motion-fast) var(--ui-ease-standard); }
    /* Gone at once, so it never trails a drag; it fades back in. */
    :host(.shown.quiet) { opacity: 0; pointer-events: none; transition: none; }
    :host(.vertical) { flex-direction: column; }
    .cell { flex: none; display: flex; align-items: center; justify-content: center; min-width: 32px; min-height: 32px; }
    .in { flex: none; display: inline-flex; align-items: center; justify-content: center; }
    .divider { flex: none; width: 1px; height: 20px; margin: 0 3px; background: var(--ui-color-border); }
    :host(.vertical) .divider { width: 20px; height: 1px; margin: 3px 0; }
    .ui-toolbar-more { display: flex; flex-direction: column; min-width: 180px; max-width: min(320px, calc(100vw - 16px)); max-height: min(60vh, 420px);
      overflow: auto; box-sizing: border-box; padding: var(--ui-space-1); background: var(--ui-color-surface-raised); color: var(--ui-color-text);
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); box-shadow: var(--ui-shadow-2);
      font-family: var(--ui-font-default); font-size: var(--ui-font-size-sm); line-height: 1.35;
      animation: ui-fade-in var(--ui-motion-fast) var(--ui-ease-standard); }
    .row { display: flex; align-items: center; gap: var(--ui-space-2); min-height: 36px; border-radius: var(--ui-radius-xs); }
    .row:hover { background: var(--ui-color-elevated-hover); }
    .control { flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: 32px; }
    .name { flex: 1; align-self: stretch; display: flex; align-items: center; padding-inline-end: var(--ui-space-3); cursor: pointer; }
    .row.named .control { flex: 1; justify-content: flex-start; }
    .row.named .name { display: none; }
    .line { flex: none; height: 1px; margin: var(--ui-space-1) 0; background: var(--ui-color-border); }
    @media (pointer: coarse) {
      /* Along the bar a finger gets its 44px; across it, the buttons' own hit areas reach past the bar. */
      :host(:not(.vertical)) .cell { min-width: var(--ui-size-touch); }
      :host(.vertical) .cell { min-height: var(--ui-size-touch); }
      .row { min-height: var(--ui-size-touch); }
      .control { min-width: var(--ui-size-touch); }
    }
    @media (prefers-reduced-motion: reduce) { :host(.shown) { transition: none; } .ui-toolbar-more { animation: none; } }
  `,
})
export class UiFloatingToolbar {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly strings = injectUiStrings();
  protected readonly moreIcon = MoreHorizontalIcon;
  protected readonly roving = new UiRovingFocus(this.el);

  /** Names it for screen readers ("Text", "Selection"). */
  readonly label = input.required<string>();
  /** What it sits beside, in the container's px (`uiRotatedBounds` for a turned box). Null hides it. */
  readonly anchor = input<UiToolbarRect | null>(null);
  /** The area it stays inside, in the container's px. Null: the container. */
  readonly bounds = input<UiToolbarRect | null>(null);
  /**
   * What it should stay clear of altogether, in the container's px: the frame around the design. It stands beside
   * it when there is room.
   */
  readonly avoid = input<UiToolbarRect | null>(null);
  /** A row or a column. Auto: a column beside `avoid` when that fits, else a row. */
  readonly orientation = input<'auto' | 'horizontal' | 'vertical'>('auto');
  /** Px kept free inside the bounds. */
  readonly margin = input(8);
  /** Px between it and the anchor. */
  readonly gap = input(12);
  /** Px above the anchor, when it needs more room there (a rotate knob). Null: `gap`. */
  readonly gapAbove = input<number | null>(null);
  readonly placement = input<'top' | 'bottom'>('top');
  /** Out of sight and out of the way while the anchor is dragged, resized or turned; back shortly (120ms) after. */
  readonly quiet = input(false);
  /** The More button's name. Default: the built-in `more` (More), which follows the app's language. */
  readonly moreLabel = input<string | undefined>(undefined);
  protected readonly moreText = computed(() => this.moreLabel() ?? this.strings.more);

  private readonly items = contentChildren(UiToolbarItem);
  private readonly sideNow = signal<UiToolbarSide>('top');
  /** Which side of the anchor it is on. */
  readonly side = this.sideNow.asReadonly();
  protected readonly open = signal(false);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly moreButton = viewChild('moreButton', { read: ElementRef<HTMLElement> });

  private readonly coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  private readonly sizes = signal<ReadonlyMap<UiToolbarItem, Size>>(new Map());
  private readonly container = signal<Size>({ w: 0, h: 0 });
  protected readonly settling = signal(false);
  private readonly hasAnchor = signal(false);
  private current: UiToolbarRect | null = null;

  private readonly area = computed<UiToolbarRect>(() => this.bounds() ?? { x: 0, y: 0, ...this.container() });
  /** Every control has been measured, so the bar's size is known without asking for it. */
  private readonly known = computed(() => this.items().length > 0 && this.items().every((i) => this.sizes().has(i)) && this.area().w > 0);

  /** How thick a column of these controls is. */
  private readonly thickness = computed(() => Math.max(CELL, ...[...this.items()].map((i) => this.sizes().get(i)?.w ?? 0)) + 2 * EDGE);
  /** It is a column now. */
  readonly vertical = computed(() => {
    const o = this.orientation();
    if (o !== 'auto') return o === 'vertical';
    const avoid = this.avoid();
    if (!avoid || !this.known()) return false;
    const area = this.area();
    const need = this.thickness() + this.gap() + this.margin();
    return avoid.x - area.x >= need || area.x + area.w - (avoid.x + avoid.w) >= need;
  });

  /** Along the bar: what a control takes, its divider included. */
  private readonly lengths = computed(() => {
    const v = this.vertical();
    const min = this.coarse ? TOUCH : CELL;
    return this.items().map((i, n) => {
      const s = this.sizes().get(i);
      return Math.max(min, (v ? s?.h : s?.w) ?? 0) + (n && i.group() ? DIVIDER : 0);
    });
  });
  /** How many of the controls are in the bar. Until they are all measured, all of them. */
  private readonly fitting = computed(() => {
    const items = this.items();
    if (!this.known()) return items.length;
    const area = this.area();
    const room = (this.vertical() ? area.h : area.w) - 2 * this.margin() - 2 * EDGE;
    return uiFitCount(this.lengths(), room, this.coarse ? TOUCH : CELL, GAP);
  });
  protected readonly visible = computed(() => this.items().slice(0, this.fitting()));
  protected readonly hidden = computed(() => this.items().slice(this.fitting()));
  protected readonly shown = computed(() => this.hasAnchor() && this.known());
  private readonly size = computed<Size>(() => {
    const n = this.fitting();
    const more = this.hidden().length ? 1 : 0;
    const cells = n + more;
    const length = this.lengths().slice(0, n).reduce((a, b) => a + b, 0) + more * (this.coarse ? TOUCH : CELL) + GAP * Math.max(0, cells - 1) + 2 * EDGE;
    if (this.vertical()) return { w: this.thickness(), h: length };
    return { w: length, h: Math.max(CELL, ...this.visible().map((i) => this.sizes().get(i)?.h ?? 0)) + 2 * EDGE };
  });

  protected readonly positions: ConnectedPosition[] = [
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -8 },
  ];

  protected readonly columnPositions: ConnectedPosition[] = [
    { originX: 'end', originY: 'bottom', overlayX: 'start', overlayY: 'bottom', offsetX: 8 },
    { originX: 'start', originY: 'bottom', overlayX: 'end', overlayY: 'bottom', offsetX: -8 },
  ];

  private observer: ResizeObserver | null = null;
  private readonly watched = new Map<Element, UiToolbarItem>();

  constructor() {
    const destroy = inject(DestroyRef);
    effect(() => {
      const anchor = this.anchor();
      untracked(() => {
        this.current = anchor;
        this.hasAnchor.set(anchor !== null);
      });
    });
    effect(() => {
      this.anchor();
      this.area();
      this.avoid();
      this.margin();
      this.gap();
      this.gapAbove();
      this.placement();
      this.size();
      untracked(() => this.place());
    });
    effect(() => {
      if (!this.shown() || this.quiet() || !this.hidden().length) this.open.set(false);
    });
    let wasQuiet = false;
    effect((onCleanup) => {
      const quiet = this.quiet();
      const ended = wasQuiet && !quiet;
      wasQuiet = quiet;
      if (quiet) untracked(() => this.settling.set(true));
      if (!ended) return;
      const timer = setTimeout(() => this.settling.set(false), SETTLE_MS);
      onCleanup(() => clearTimeout(timer));
    });
    // The button says it opens something, and whether it is open.
    effect(() => {
      const open = this.open();
      const button = (this.moreButton()?.nativeElement as HTMLElement | undefined)?.querySelector('button');
      button?.setAttribute('aria-haspopup', 'dialog');
      button?.setAttribute('aria-expanded', String(open));
    });
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    if (typeof ResizeObserver !== 'undefined') this.observer = new ResizeObserver((entries) => this.measured(entries));
    destroy.onDestroy(() => {
      this.observer?.disconnect();
      this.roving.stop();
    });
    afterNextRender(() => {
      const parent = this.el.offsetParent;
      if (parent) this.observer?.observe(parent);
      this.roving.start();
    });
  }

  /** Follows an anchor that moves every frame, without change detection. The next `anchor` takes over from it. */
  moveTo(rect: UiToolbarRect): void {
    this.current = rect;
    if (!this.hasAnchor()) this.hasAnchor.set(true);
    this.place();
  }

  /** @internal */
  watch(el: Element, item: UiToolbarItem): void {
    this.watched.set(el, item);
    this.observer?.observe(el, { box: 'border-box' });
  }

  /** @internal */
  unwatch(el: Element): void {
    this.watched.delete(el);
    this.observer?.unobserve(el);
  }

  private measured(entries: ResizeObserverEntry[]): void {
    let sizes: Map<UiToolbarItem, Size> | null = null;
    for (const e of entries) {
      const item = this.watched.get(e.target);
      if (!item) {
        // The container, in its padding box: what an absolute child is placed in.
        const c = e.target as HTMLElement;
        if (c.contains(this.el)) this.container.set({ w: c.clientWidth, h: c.clientHeight });
        continue;
      }
      const box = e.borderBoxSize?.[0];
      const next = { w: box?.inlineSize ?? 0, h: box?.blockSize ?? 0 };
      const was = this.sizes().get(item);
      // Zero while hidden with its page: what it was still holds.
      if (next.w > 0 && (was?.w !== next.w || was?.h !== next.h)) (sizes ??= new Map(this.sizes())).set(item, next);
    }
    if (sizes) {
      // Controls that are gone don't need remembering.
      const items = new Set(this.items());
      for (const k of sizes.keys()) if (!items.has(k)) sizes.delete(k);
      this.sizes.set(sizes);
    }
  }

  private place(): void {
    const anchor = this.current;
    if (!anchor) return;
    const at = uiPlaceToolbar(anchor, this.size(), this.area(), {
      avoid: this.avoid(),      margin: this.margin(), gap: this.gap(), gapAbove: this.gapAbove(), placement: this.placement(),
    });
    // Whole px: text on half a pixel is blurred.
    this.el.style.transform = `translate3d(${Math.round(at.x)}px, ${Math.round(at.y)}px, 0)`;
    if (at.side !== this.sideNow()) this.sideNow.set(at.side);
  }

  protected onKey(e: KeyboardEvent): void {
    this.roving.key(e, this.vertical() ? 'vertical' : 'horizontal');
  }

  /** The control already says its label in words. */
  protected says(control: HTMLElement, label: string): boolean {
    return control.textContent?.trim().toLowerCase() === label.trim().toLowerCase();
  }

  /** A press on a row's name is a press on its control. */
  protected forward(e: Event, control: HTMLElement): void {
    e.stopPropagation();
    const target = control.querySelector<HTMLElement>('button, a[href], input, select, textarea, [tabindex]');
    target?.focus();
    target?.click();
  }

  protected pressed(e: Event, item: UiToolbarItem): void {
    const target = (e.target as Element).closest('button, a[href], [role="button"]');
    if (!target || item.keepOpen() || target.hasAttribute('aria-haspopup') || target.hasAttribute('aria-expanded')) return;
    this.close();
  }

  protected escape(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.close();
  }

  private close(): void {
    // Focus goes back to the button, unless the press moved it somewhere of its own.
    const inside = !!this.panel()?.nativeElement.contains(document.activeElement);
    this.open.set(false);
    if (inside) (this.moreButton()?.nativeElement as HTMLElement | undefined)?.querySelector('button')?.focus();
  }

  protected outside(e: MouseEvent): void {
    const target = e.target as Element;
    // The button toggles it itself, and a picker opened from inside it is an overlay of its own.
    if ((this.moreButton()?.nativeElement as HTMLElement | undefined)?.contains(target) || target.closest('.cdk-overlay-container')) return;
    this.open.set(false);
  }

  protected focusPanel(): void {
    queueMicrotask(() => this.panel()?.nativeElement.querySelector<HTMLElement>('button:not([disabled]), a[href], input, select, textarea, [tabindex]')?.focus());
  }
}
