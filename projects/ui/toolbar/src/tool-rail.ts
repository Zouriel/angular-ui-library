import { isPlatformBrowser } from '@angular/common';
import { CdkConnectedOverlay, CdkOverlayOrigin, type ConnectedPosition } from '@angular/cdk/overlay';
import {
  Component, DestroyRef, ElementRef, PLATFORM_ID, afterNextRender, booleanAttribute, computed, effect, inject, input, output, signal, viewChild,
} from '@angular/core';
import { HugeiconsIconComponent, type IconSvgObject } from '@hugeicons/angular';
import MoreHorizontalIcon from '@hugeicons/core-free-icons/MoreHorizontalIcon';
import { UiTourAnchor, injectUiStrings } from '@zouriel/ui';
import { uiFitCount } from './place';
import { UiRovingFocus } from './roving';

/** One tool of a `ui-tool-rail`. */
export interface UiTool {
  id: string;
  /** One short word: it is drawn under the icon. */
  label: string;
  icon: IconSvgObject;
  disabled?: boolean;
  /** Starts a new group: a divider before it. */
  group?: boolean;
  /** Its key, shown in the More menu and told to screen readers ("T"). */
  shortcut?: string;
  /** false for one that only opens or does something: it has no pressed state. */
  toggle?: boolean;
  /** A guided tour anchor (`uiTourAnchor`). */
  anchor?: string;
}

/** What a tool takes along a column and along a row, the gap after it, a group's divider, and the surface's edge each side. */
const ROW = 54;
const COLUMN = 64;
const GAP = 2;
const DIVIDER = 9;
const EDGE = 5;

/**
 * `ui-tool-rail`: an editor's tools, each an icon with its name under it, on a small floating surface.
 *
 * Give the element the height it may use (`top` and `bottom` in a positioned parent, a grid cell) or, `horizontal`, the
 * width: the surface is only as long as its tools, and lets the pointer through beside it. Tools that don't fit go under More, after
 * the ones that always live there (`more`). More looks pressed while the tool in use is inside it.
 *
 * `value` is the tool in use; the rail never changes it, it reports the press (`toolSelect`). Keyboard: one Tab stop,
 * then the arrow keys, Home and End.
 */
@Component({
  selector: 'ui-tool-rail',
  imports: [CdkOverlayOrigin, CdkConnectedOverlay, HugeiconsIconComponent, UiTourAnchor],
  host: {
    class: 'ui-tool-rail',
    '[class.horizontal]': 'orientation() === "horizontal"',
    '[class.floating]': 'floating()',
  },
  template: `
    <!-- As long as every tool would be: what the element asks for when nothing limits it. -->
    <span class="want" aria-hidden="true" [style.height.px]="horizontal() ? null : wanted()" [style.width.px]="horizontal() ? wanted() : null"></span>
    <div #surface class="surface" role="toolbar" [attr.aria-label]="label()" [attr.aria-orientation]="orientation()"
      (keydown)="roving?.key($event, orientation())" (focusin)="roving?.focused($event.target)">
      @for (t of visible(); track t.id) {
        @if (t.group && !$first) { <span class="divider" aria-hidden="true"></span> }
        <button type="button" class="tool" [class.on]="on(t)" [disabled]="t.disabled" [attr.data-id]="t.id" [uiTourAnchor]="t.anchor"
          [attr.aria-pressed]="t.toggle === false ? null : on(t)" [attr.aria-keyshortcuts]="t.shortcut || null" (click)="toolSelect.emit(t)">
          <hugeicons-icon [icon]="t.icon" [size]="20" [strokeWidth]="1.7" aria-hidden="true" />
          <span class="label">{{ t.label }}</span>
        </button>
      }
      @if (tucked().length) {
        <button #moreButton type="button" class="tool" [class.on]="moreOn()" aria-haspopup="menu" [attr.aria-expanded]="open()"
          cdkOverlayOrigin #origin="cdkOverlayOrigin" (click)="open.set(!open())">
          <hugeicons-icon [icon]="moreIcon" [size]="20" [strokeWidth]="1.7" aria-hidden="true" />
          <span class="label">{{ moreText() }}</span>
        </button>
        <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="open()"
          [cdkConnectedOverlayPositions]="horizontal() ? above : beside" [cdkConnectedOverlayPush]="true" [cdkConnectedOverlayViewportMargin]="8"
          (overlayOutsideClick)="outside($event)" (attach)="focusMenu()" (detach)="open.set(false)">
          <div #menu class="ui-tool-menu" role="menu" [attr.aria-label]="moreText()" (keydown)="onMenuKey($event)">
            @for (t of tucked(); track t.id) {
              @if (t.group && !$first) { <span class="line" role="separator"></span> }
              <button type="button" class="item" [class.on]="on(t)" [disabled]="t.disabled" [attr.data-id]="t.id"
                [attr.role]="t.toggle === false ? 'menuitem' : 'menuitemcheckbox'" [attr.aria-checked]="t.toggle === false ? null : on(t)"
                [attr.aria-keyshortcuts]="t.shortcut || null" (click)="choose(t)">
                <hugeicons-icon [icon]="t.icon" [size]="18" [strokeWidth]="1.7" aria-hidden="true" />
                <span class="text">{{ t.label }}</span>
                @if (t.shortcut) { <span class="key" aria-hidden="true">{{ t.shortcut }}</span> }
              </button>
            }
          </div>
        </ng-template>
      }
    </div>
  `,
  styles: `
    :host { position: relative; display: block; box-sizing: border-box; width: 74px; min-height: 0; max-height: 100%; pointer-events: none;
      font-family: var(--ui-font-default); }
    :host(.horizontal) { width: auto; min-width: 0; max-width: 100%; height: 64px; }
    .want { display: block; }
    .surface { position: absolute; left: 0; top: 0; box-sizing: border-box; display: flex; flex-direction: column; gap: 2px; width: 74px; padding: 5px;
      color: var(--ui-color-text); pointer-events: auto; }
    :host(.horizontal) .surface { flex-direction: row; width: max-content; height: 64px; left: 50%; translate: -50% 0; }
    :host(.floating) .surface { padding: var(--ui-space-1); background: var(--ui-color-surface-raised); border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-2); }
    .tool { position: relative; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
      box-sizing: border-box; width: 64px; height: 54px; padding: 0 1px; border: 0;
      border-radius: max(var(--ui-radius-xs), calc(var(--ui-radius-lg) - var(--ui-space-1)));
      background: transparent; color: var(--ui-color-text-secondary); font: inherit; cursor: pointer;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard), color var(--ui-motion-fast) var(--ui-ease-standard); }
    .tool:hover:not(:disabled) { background: var(--ui-color-elevated-hover); color: var(--ui-color-text); }
    .tool.on, .tool.on:hover:not(:disabled) { background: var(--ui-color-selected); color: var(--ui-color-primary); --ui-color-icon: currentColor; }
    .tool:active:not(:disabled) { transform: scale(var(--ui-scale-press)); }
    .tool:focus-visible, .item:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); }
    .tool:disabled, .item:disabled { opacity: .5; cursor: not-allowed; }
    .label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; line-height: 14px; font-weight: 500; }
    .divider { flex: none; align-self: center; width: 32px; height: 1px; margin: 3px 0; background: var(--ui-color-border); }
    :host(.horizontal) .divider { width: 1px; height: 32px; margin: 0 3px; }
    .ui-tool-menu { display: flex; flex-direction: column; min-width: 190px; max-height: min(70vh, 480px); overflow: auto; box-sizing: border-box; padding: var(--ui-space-1);
      background: var(--ui-color-surface-raised); color: var(--ui-color-text); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg);
      box-shadow: var(--ui-shadow-2); font-family: var(--ui-font-default); font-size: var(--ui-font-size-sm); line-height: 1.35;
      animation: ui-fade-in var(--ui-motion-fast) var(--ui-ease-standard); }
    .item { flex: none; display: flex; align-items: center; gap: var(--ui-space-3); min-height: 36px; padding: 0 var(--ui-space-3); border: 0;
      border-radius: max(var(--ui-radius-xs), calc(var(--ui-radius-lg) - var(--ui-space-1)));
      background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .item:hover:not(:disabled) { background: var(--ui-color-elevated-hover); }
    .item.on { background: var(--ui-color-selected); color: var(--ui-color-primary); --ui-color-icon: currentColor; }
    .text { flex: 1; }
    .key { color: var(--ui-color-text-muted); font: 500 11px var(--ui-font-mono); }
    .line { flex: none; height: 1px; margin: var(--ui-space-1) 0; background: var(--ui-color-border); }
    @media (pointer: coarse) { .item { min-height: var(--ui-size-touch); } }
    @media (prefers-reduced-motion: reduce) { .tool { transition: none; } .ui-tool-menu { animation: none; } }
  `,
})
export class UiToolRail {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly strings = injectUiStrings();
  protected readonly moreIcon = MoreHorizontalIcon;

  /** Names it for screen readers ("Tools"). */
  readonly label = input.required<string>();
  readonly tools = input.required<readonly UiTool[]>();
  /** Tools that always live under More. */
  readonly more = input<readonly UiTool[]>([]);
  /** The tool in use. */
  readonly value = input<string | null>(null);
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** On a raised surface of its own; false when it lies in one already. */
  readonly floating = input(true, { transform: booleanAttribute });
  /** The More button's name. Default: the built-in `more` (More), which follows the app's language. */
  readonly moreLabel = input<string | undefined>(undefined);
  readonly toolSelect = output<UiTool>();

  protected readonly moreText = computed(() => this.moreLabel() ?? this.strings.more);
  protected readonly horizontal = computed(() => this.orientation() === 'horizontal');
  protected readonly open = signal(false);
  private readonly room = signal<{ w: number; h: number } | null>(null);
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly moreButton = viewChild<ElementRef<HTMLElement>>('moreButton');
  protected roving: UiRovingFocus | null = null;

  private readonly each = computed(() => (this.horizontal() ? COLUMN : ROW));
  private readonly sizes = computed(() => this.tools().map((t, n) => this.each() + (n && t.group ? DIVIDER : 0)));
  /** The length with every tool out. */
  protected readonly wanted = computed(() => {
    const more = this.more().length ? 1 : 0;
    const n = this.tools().length + more;
    return this.sizes().reduce((a, b) => a + b, 0) + more * this.each() + GAP * Math.max(0, n - 1) + 2 * EDGE;
  });
  private readonly fitting = computed(() => {
    const room = this.room();
    if (!room) return this.tools().length;
    return uiFitCount(this.sizes(), (this.horizontal() ? room.w : room.h) - 2 * EDGE, this.each(), GAP, this.more().length > 0);
  });
  protected readonly visible = computed(() => this.tools().slice(0, this.fitting()));
  protected readonly tucked = computed(() => [...this.tools().slice(this.fitting()), ...this.more()]);
  protected readonly moreOn = computed(() => this.tucked().some((t) => this.on(t)));

  protected readonly beside: ConnectedPosition[] = [
    { originX: 'end', originY: 'bottom', overlayX: 'start', overlayY: 'bottom', offsetX: 8 },
    { originX: 'start', originY: 'bottom', overlayX: 'end', overlayY: 'bottom', offsetX: -8 },
  ];
  protected readonly above: ConnectedPosition[] = [
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -8 },
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
  ];

  constructor() {
    effect(() => {
      if (!this.tucked().length) this.open.set(false);
    });
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      this.roving = new UiRovingFocus(this.surface().nativeElement);
      this.roving.start();
      destroy.onDestroy(() => this.roving?.stop());
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([e]) => {
        const box = e.borderBoxSize?.[0];
        // Zero while its page is hidden: keep what it had.
        if (box && box.inlineSize > 0 && box.blockSize > 0) this.room.set({ w: box.inlineSize, h: box.blockSize });
      });
      observer.observe(this.el, { box: 'border-box' });
      destroy.onDestroy(() => observer.disconnect());
    });
  }

  protected on(t: UiTool): boolean {
    return t.toggle !== false && t.id === this.value();
  }

  protected choose(t: UiTool): void {
    this.close();
    this.toolSelect.emit(t);
  }

  private close(): void {
    this.open.set(false);
    this.moreButton()?.nativeElement.focus();
  }

  protected outside(e: MouseEvent): void {
    // The button toggles it itself.
    if (!this.moreButton()?.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  protected focusMenu(): void {
    queueMicrotask(() => this.menuItems()[0]?.focus());
  }

  private menuItems(): HTMLElement[] {
    return [...(this.menu()?.nativeElement.querySelectorAll<HTMLElement>('.item:not([disabled])') ?? [])];
  }

  protected onMenuKey(e: KeyboardEvent): void {
    const items = this.menuItems();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (at + 1) % items.length, ArrowUp: (at - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[e.key];
    if (to !== undefined) items[to]?.focus();
    else if (e.key === 'Escape') { e.stopPropagation(); this.close(); }
    // Not prevented: Tab moves on from the button.
    else if (e.key === 'Tab') { this.close(); return; }
    else return;
    e.preventDefault();
  }
}
