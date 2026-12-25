import {
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import { uiCloseOnBack, UiScrollFade } from '@zouriel/ui/behaviors';
import AiChat02Icon from '@hugeicons/core-free-icons/AiChat02Icon';
import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon';
import Cancel01Icon from '@hugeicons/core-free-icons/Cancel01Icon';
import InformationCircleIcon from '@hugeicons/core-free-icons/InformationCircleIcon';
import SparklesIcon from '@hugeicons/core-free-icons/SparklesIcon';

export type UiChatLauncher = 'hover' | 'floating' | 'draggable';
export type UiChatPosition = 'start' | 'end';
export type UiChatLauncherSize = 'sm' | 'md';
export interface UiChatHeadPosition {
  x: number;
  y: number;
}
/** Room kept free between the window's edges and the chat, in pixels. An edge left out keeps its usual gap. */
export interface UiChatInsets {
  top?: number;
  bottom?: number;
  /** The docked side; for the draggable bubble, both sides. */
  side?: number;
}

let nextWidgetId = 0;
/** The draggable bubble's usual gap to the window's edges. */
const EDGE = 16;

/**
 * `ui-chat-widget` — a corner-docked or draggable chat launcher and panel with header,
 * optional notice bar, auto-scrolling message log, quick-actions slot, and footer slot.
 *
 * Page clearance: while the launcher shows, `--ui-chat-clearance` is set on the root element (0px otherwise).
 * Pad the page's main content and footer with it (`padding-block-end: var(--ui-chat-clearance)`); bottom
 * `ui-toast-host` stacks already sit above it.
 *
 * Over an app's own bars (0.133): `insets` keeps the bubble and its panel clear of a toolbar, a sheet or a
 * timeline, and follows them as they change; `size="sm"` is a 52px bubble; `busy` turns a ring around the
 * closed bubble while the assistant works.
 */
@Component({
  selector: 'ui-chat-widget',
  imports: [HugeiconsIconComponent, UiScrollFade],
  host: {
    '[class.open]': 'open()',
    '[class.at-start]': "position() === 'start'",
    '[class.drag-mode]': "launcher() === 'draggable'",
    '[class.tucked]': 'tucked()',
    '[class.sm]': "size() === 'sm'",
    '[style.--ui-chat-inset-bottom]': 'px(insets().bottom)',
    '[style.--ui-chat-inset-side]': 'px(insets().side)',
    '[style.--ui-chat-panel-trim]': 'px(panelTrim())',
    '(keydown.escape)': 'escape($event)',
    '(window:scroll)': 'onPageScroll()',
    '(window:resize)': 'measure()',
  },
  template: `
    @if (open()) {
      <section
        #panel
        class="panel"
        role="dialog"
        aria-modal="false"
        [attr.aria-labelledby]="titleId"
        tabindex="-1"
        [style.left.px]="launcher() === 'draggable' && headOnLeft() ? panelLeft() : null"
        [style.right.px]="launcher() === 'draggable' && !headOnLeft() ? panelRight() : null"
        [style.top.px]="launcher() === 'draggable' ? panelTop() : null"
        [class.opens-down]="launcher() === 'draggable' && opensDown()"
      >
        <header>
          <!-- A second place to press for the pointer; the arrow is the one that is read out and focused. -->
          <div class="avatar" (click)="setOpen(false)">
            <ng-content select="[chat-avatar]" />
            <hugeicons-icon class="avatar-fallback" aria-hidden="true" [icon]="sparkIcon" [strokeWidth]="1.8" [size]="26" />
          </div>
          <div class="who">
            <h2 [id]="titleId">{{ title() }}</h2>
            @if (subtitle()) {
              <p>{{ subtitle() }}</p>
            }
          </div>
          <ng-content select="[chat-header-actions]" />
          <button class="icon" type="button" [attr.aria-label]="closeLabel()" (click)="setOpen(false)">
            <hugeicons-icon aria-hidden="true" [icon]="downIcon" [strokeWidth]="1.8" [size]="20" />
          </button>
        </header>
        @if (notice()) {
          <div class="notice">
            <hugeicons-icon aria-hidden="true" [icon]="infoIcon" [strokeWidth]="1.8" [size]="15" />
            <span>{{ notice() }}</span>
          </div>
        }
        <div #log class="log" role="log" aria-live="polite" tabindex="0" uiScrollFade uiScrollFadeAxis="y" (scroll)="logScrolled()"><ng-content /></div>
        <div class="quick"><ng-content select="[chat-quick-actions]" /></div>
        <footer><ng-content select="[chat-footer]" /></footer>
      </section>
    }
    @if (teaser() && launcher() === 'floating' && !open() && !teaserGone()) {
      <div class="teaser" role="status">
        <span>{{ teaser() }}</span>
        <button type="button" aria-label="Dismiss" (click)="dismissTeaser()">
          <hugeicons-icon aria-hidden="true" [icon]="cancelIcon" [strokeWidth]="1.8" [size]="16" />
        </button>
      </div>
    }
    @if (!hidden()) {
      <button
        #launch
        type="button"
        class="launcher"
        [class.pill]="launcher() === 'hover'"
        [class.dragging]="dragging()"
        [attr.aria-label]="busy() && !open() ? launcherLabel() + ', ' + busyLabel() : launcherLabel()"
        [attr.aria-expanded]="open()"
        [style.left.px]="launcher() === 'draggable' ? head().x : null"
        [style.top.px]="launcher() === 'draggable' ? head().y : null"
        (click)="launchClick($event)"
        (pointerdown)="down($event)"
        (pointermove)="move($event)"
        (pointerup)="up($event)"
        (pointercancel)="up($event)"
        (keydown)="launcherKey($event)"
      >
        <hugeicons-icon
          aria-hidden="true"
          [icon]="open() ? downIcon : launcher() === 'hover' ? sparkIcon : chatIcon" [strokeWidth]="1.8"
          [size]="size() === 'sm' ? 26 : open() || launcher() === 'hover' ? 30 : 32"
        />
        @if (busy() && !open()) {
          <span class="ring" aria-hidden="true"></span>
        }
        @if (launcher() === 'hover') {
          <span class="pill-copy">
            <b>{{ label() }}</b>
            <small>{{ hint() }}</small>
          </span>
        }
        @if (unread() > 0 && !open()) {
          <span class="badge" [attr.aria-label]="unread() + ' unread'">{{ unread() > 99 ? '99+' : unread() }}</span>
        }
      </button>
    }
    @if (dragging() && dismissible()) {
      <div class="drop" aria-hidden="true">
        <hugeicons-icon aria-hidden="true" [icon]="cancelIcon" [strokeWidth]="1.8" [size]="22" />
      </div>
    }
  `,
  styles: `
    :host {
      position: fixed;
      z-index: 60;
      /* Above an assistance bar pinned to the bottom of the screen (it sets --ui-assistance-bar-height). */
      inset-block-end: calc(var(--ui-chat-inset-bottom, var(--ui-space-6)) + var(--ui-assistance-bar-height, 0px) + env(safe-area-inset-bottom));
      inset-inline-end: calc(var(--ui-chat-inset-side, var(--ui-space-6)) + env(safe-area-inset-right));
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: var(--ui-space-3);
      font-family: var(--ui-font-default);
      color: var(--ui-color-text);
    }
    :host(.at-start) {
      inset-inline-end: auto;
      inset-inline-start: calc(var(--ui-chat-inset-side, var(--ui-space-6)) + env(safe-area-inset-left));
      align-items: flex-start;
    }
    .panel {
      width: 380px;
      height: min(600px, calc(100dvh - 112px - var(--ui-chat-panel-trim, 0px)));
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--ui-color-surface);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius-lg);
      box-shadow: var(--ui-shadow-3);
      animation: panel-in var(--ui-motion-base) var(--ui-ease-decelerate);
      transform-origin: bottom right;
      overscroll-behavior: contain;
    }
    :host(.at-start) .panel {
      transform-origin: bottom left;
    }
    .panel.opens-down {
      transform-origin: top right;
    }
    :host(.at-start) .panel.opens-down {
      transform-origin: top left;
    }
    header {
      display: flex;
      align-items: center;
      gap: var(--ui-space-3);
      padding: 14px var(--ui-space-3);
      border-bottom: 1px solid var(--ui-color-border-subtle, var(--ui-color-border));
    }
    .avatar {
      flex: none;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: var(--ui-color-primary);
      color: var(--ui-color-primary-contrast);
      cursor: pointer;
    }
    .avatar:has([chat-avatar]) .avatar-fallback {
      display: none;
    }
    .who {
      flex: 1;
      min-width: 0;
    }
    .who h2 {
      margin: 0;
      font-size: calc(16px * var(--ui-font-scale));
      line-height: 1.3;
    }
    .who p {
      margin: 2px 0 0;
      font-size: var(--ui-font-size-sm);
      color: var(--ui-color-text-muted);
    }
    .icon {
      flex: none;
      width: 40px;
      height: 40px;
      border: 0;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: none;
      color: var(--ui-color-icon);
      cursor: pointer;
    }
    .icon:hover {
      background: var(--ui-color-surface-hover);
    }
    button:focus-visible,
    .panel:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
    }
    .notice {
      display: flex;
      gap: var(--ui-space-2);
      align-items: center;
      padding: var(--ui-space-2) var(--ui-space-4);
      font-size: 12.5px;
      line-height: 1.4;
      color: var(--ui-color-text-secondary);
      background: var(--ui-color-surface-subtle);
      border-bottom: 1px solid var(--ui-color-border-subtle, var(--ui-color-border));
    }
    .notice hugeicons-icon {
      flex: none;
      color: var(--ui-color-info);
    }
    .log {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: var(--ui-space-4);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .quick:empty,
    footer:empty {
      display: none;
    }
    .quick {
      padding: 0 var(--ui-space-4) var(--ui-space-3);
    }
    .launcher {
      position: relative;
      flex: none;
      width: 64px;
      height: 64px;
      border: 0;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--ui-color-primary);
      color: var(--ui-color-primary-contrast);
      box-shadow: var(--ui-shadow-2);
      cursor: pointer;
      touch-action: none;
      user-select: none;
    }
    /* On a filled circle the icon takes the circle's text colour, not the page's icon colour. */
    .launcher hugeicons-icon,
    .avatar hugeicons-icon,
    .drop hugeicons-icon {
      color: inherit;
    }
    .launcher:hover {
      box-shadow: var(--ui-shadow-3);
    }
    :host(.sm) .launcher:not(.pill) {
      width: 52px;
      height: 52px;
    }
    /* The assistant is working while its panel is closed. */
    .ring {
      position: absolute;
      inset: -5.5px;
      box-sizing: border-box;
      border: 2.5px solid transparent;
      border-block-start-color: var(--ui-color-accent);
      border-radius: 50%;
      pointer-events: none;
      animation: ring-turn 1.1s linear infinite;
    }
    /* The pill clips what is outside it, so the ring goes around its icon. */
    .pill .ring {
      inset: 3px auto 3px 3px;
      width: 58px;
      border-block-start-color: currentColor;
    }
    @keyframes ring-turn {
      to {
        transform: rotate(1turn);
      }
    }
    .badge {
      position: absolute;
      inset-block-start: -3px;
      inset-inline-end: -3px;
      min-width: 20px;
      height: 20px;
      padding: 0 4px;
      box-sizing: border-box;
      border-radius: var(--ui-radius-pill);
      display: grid;
      place-items: center;
      background: var(--ui-color-accent);
      color: var(--ui-color-accent-contrast);
      border: 2px solid var(--ui-color-surface);
      font-size: 11px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .teaser {
      max-width: 260px;
      display: flex;
      gap: var(--ui-space-2);
      align-items: flex-start;
      padding: var(--ui-space-3);
      background: var(--ui-color-surface-raised);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius-lg);
      border-end-end-radius: var(--ui-radius-xs);
      box-shadow: var(--ui-shadow-2);
      font-size: var(--ui-font-size-sm);
      line-height: 1.45;
    }
    :host(.at-start) .teaser {
      border-end-end-radius: var(--ui-radius-lg);
      border-end-start-radius: var(--ui-radius-xs);
    }
    .teaser button {
      flex: none;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--ui-color-icon);
      display: grid;
      place-items: center;
      cursor: pointer;
    }
    .pill {
      width: auto;
      max-width: 64px;
      padding: 0 17px;
      border-radius: 32px;
      gap: 0;
      overflow: hidden;
      transition:
        max-width var(--ui-motion-base) var(--ui-ease-standard),
        box-shadow var(--ui-motion-base) var(--ui-ease-standard);
    }
    .pill-copy {
      max-width: 0;
      opacity: 0;
      white-space: nowrap;
      text-align: start;
      transition:
        max-width var(--ui-motion-base) var(--ui-ease-standard),
        opacity var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .pill-copy b,
    .pill-copy small {
      display: block;
    }
    .pill-copy b {
      font-size: var(--ui-font-size-md);
    }
    .pill-copy small {
      font-size: 12px;
      opacity: 0.85;
    }
    @media (hover: hover) and (pointer: fine) {
      .pill:hover,
      .pill:focus-visible {
        max-width: 340px;
        gap: var(--ui-space-3);
        padding-inline-end: 22px;
      }
      .pill:hover .pill-copy,
      .pill:focus-visible .pill-copy {
        max-width: 260px;
        opacity: 1;
      }
    }
    @media (hover: none) {
      .pill {
        max-width: 340px;
        gap: var(--ui-space-3);
        padding-inline-end: 22px;
      }
      .pill-copy {
        max-width: 260px;
        opacity: 1;
      }
    }
    :host(.drag-mode) {
      inset: 0;
      pointer-events: none;
    }
    :host(.drag-mode) .launcher {
      position: fixed;
      pointer-events: auto;
      cursor: grab;
      transition:
        left var(--ui-motion-base) var(--ui-ease-decelerate),
        top var(--ui-motion-base) var(--ui-ease-decelerate),
        transform var(--ui-motion-fast) var(--ui-ease-standard),
        box-shadow var(--ui-motion-fast) var(--ui-ease-standard);
    }
    :host(.drag-mode) .launcher.dragging {
      transition: none;
    }
    :host(.drag-mode) .panel {
      position: fixed;
      pointer-events: auto;
    }
    .dragging {
      cursor: grabbing;
      transform: scale(1.08);
      box-shadow: var(--ui-shadow-3);
    }
    .drop {
      position: fixed;
      inset-block-end: calc(28px + var(--ui-chat-inset-bottom, 0px) + env(safe-area-inset-bottom));
      left: 50%;
      translate: -50% 0;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: color-mix(in srgb, var(--ui-color-danger) 14%, var(--ui-color-surface));
      color: var(--ui-color-danger);
      border: 1px solid var(--ui-color-danger);
      pointer-events: none;
    }
    @keyframes panel-in {
      from {
        opacity: 0;
        transform: scale(0.95);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }
    @media (max-width: 600px) {
      /* Phones: a smaller bubble, and out of the way while the person scrolls down through content (back on
         scrolling up, at the page's end, or when it has keyboard focus). */
      :host(:not(.drag-mode)) .launcher {
        width: 52px;
        height: 52px;
        transition: transform var(--ui-motion-base) var(--ui-ease-standard), opacity var(--ui-motion-base) var(--ui-ease-standard);
      }
      :host(.tucked:not(.open):not(.drag-mode)) .launcher:not(:focus-visible) {
        transform: translateY(calc(100% + var(--ui-space-8)));
        opacity: 0;
        pointer-events: none;
      }
      :host(.open) {
        inset: 0;
        display: block;
      }
      :host(.open) .panel {
        width: 100%;
        height: 100%;
        left: 0 !important;
        right: 0 !important;
        top: 0 !important;
        bottom: 0 !important;
        border: 0;
        border-radius: 0;
      }
      :host(.open) .launcher {
        display: none;
      }
      .panel header {
        padding-top: calc(14px + env(safe-area-inset-top));
      }
      .panel footer {
        padding-bottom: env(safe-area-inset-bottom);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .panel,
      .ring {
        animation: none;
      }
      .ring {
        border-color: var(--ui-color-accent);
      }
      .pill .ring {
        border-color: currentColor;
      }
      .pill,
      .pill-copy,
      :host(.drag-mode) .launcher {
        transition: none;
      }
    }
  `,
})
export class UiChatWidget implements OnDestroy {
  readonly open = model(false);
  readonly position = input<UiChatPosition>('end');
  readonly unread = input(0);
  readonly title = input('Assistant');
  readonly subtitle = input('');
  readonly notice = input('');
  readonly launcherLabel = input('Open the assistant');
  readonly closeLabel = input('Close the assistant');
  readonly launcher = input<UiChatLauncher>('floating');
  readonly label = input('Ask the Assistant');
  readonly hint = input('Questions, or help with an application');
  readonly teaser = input('');
  /**
   * Draggable launcher only: show the X drop zone while dragging, and hide the bubble when it is dropped there
   * (`dismissed` fires). Turn it off where the assistant must stay reachable from the page itself.
   */
  readonly dismissible = input(true);
  /** Room to keep between the window's edges and the chat: a toolbar along the bottom, an open sheet. */
  readonly insets = input<UiChatInsets>({});
  /** 'sm' is a 52px bubble at every width; 'md' is 64px (52px docked on a phone). */
  readonly size = input<UiChatLauncherSize>('md');
  /** The assistant is working: a ring turns around the closed bubble. */
  readonly busy = input(false);
  readonly busyLabel = input('Working');

  /** The browser's Back button closes the open chat instead of leaving the page (see `uiCloseOnBack`). */
  readonly closeOnBack = input(false);

  readonly dismissed = output<void>();
  readonly teaserDismissed = output<void>();
  readonly positionChange = output<UiChatHeadPosition>();

  protected readonly titleId = `ui-chat-title-${++nextWidgetId}`;
  protected readonly chatIcon = AiChat02Icon;
  protected readonly sparkIcon = SparklesIcon;
  protected readonly downIcon = ArrowDown01Icon;
  protected readonly cancelIcon = Cancel01Icon;
  protected readonly infoIcon = InformationCircleIcon;

  protected readonly teaserGone = signal(false);
  protected readonly hidden = signal(false);
  /** Scrolling down on a phone: the bubble slides out of the way (CSS applies it on narrow screens only). */
  protected readonly tucked = signal(false);
  private lastScrollY = 0;

  protected onPageScroll(): void {
    if (typeof window === 'undefined') return;
    const y = window.scrollY;
    const delta = y - this.lastScrollY;
    if (Math.abs(delta) < 8) return;
    this.lastScrollY = y;
    const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 4;
    this.tucked.set(delta > 0 && !atEnd && !this.open());
  }
  protected readonly dragging = signal(false);

  /**
   * The height of an assistance bar pinned to the bottom of the screen (`--ui-assistance-bar-height` on the root),
   * so the draggable bubble's resting place is above it; it follows the bar as it grows, appears or hides.
   */
  private readonly barHeight = signal(0);
  private readonly win = signal({ w: 1024, h: 768 });
  /** Where the bubble is while it is dragged; let go, it rests on a side. */
  private readonly dragAt = signal<UiChatHeadPosition | null>(null);
  private readonly headSide = signal<'left' | 'right' | null>(null);
  /** The height the person left it at. Insets move the bubble, never this, so it goes back when there is room. */
  private readonly headY = signal<number | null>(null);
  /** The bubble's width and height. */
  protected readonly bubble = computed(() => (this.size() === 'sm' ? 52 : 64));
  private readonly bounds = computed(() => {
    const { w, h } = this.win();
    const { top = EDGE, bottom = EDGE, side = EDGE } = this.insets();
    return { left: side, right: Math.max(side, w - this.bubble() - side), top, bottom: Math.max(top, h - this.bubble() - bottom) };
  });
  protected readonly head = computed<UiChatHeadPosition>(() => {
    const drag = this.dragAt();
    if (drag) return drag;
    const b = this.bounds();
    const side = this.headSide() ?? (this.position() === 'start' ? 'left' : 'right');
    const y = this.headY() ?? b.bottom - this.barHeight();
    return { x: side === 'left' ? b.left : b.right, y: Math.min(Math.max(b.top, y), b.bottom) };
  });
  protected readonly headOnLeft = computed(() => this.head().x + this.bubble() / 2 < this.win().w / 2);
  /** How much shorter than usual the panel is, so it fits between the insets with the bubble beside it. */
  protected readonly panelTrim = computed(() => {
    const drag = this.launcher() === 'draggable';
    const { top, bottom, side } = this.insets();
    if (top === undefined && bottom === undefined && side === undefined && this.size() === 'md') return 0;
    return (top === undefined ? 0 : top - (drag ? EDGE : 12)) + (bottom === undefined ? 0 : bottom - (drag ? EDGE : 24)) + this.bubble() - 64;
  });

  protected px(value: number | undefined): string | null {
    return value ? `${value}px` : value === 0 ? '0px' : null;
  }

  protected measure(): void {
    if (typeof window !== 'undefined') this.win.set({ w: window.innerWidth, h: window.innerHeight });
  }

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly launch = viewChild<ElementRef<HTMLButtonElement>>('launch');
  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private observer?: MutationObserver;
  private resizing?: ResizeObserver;
  private wasOpen = false;
  private start?: { x: number; y: number; hx: number; hy: number; t: number };
  private moved = false;

  /**
   * While the launcher shows, the page keeps `--ui-chat-clearance` free at its bottom (set on the root element):
   * shells pad their main content and footer with it and bottom toasts stack above it, so no field, button,
   * table cell or toast can sit under the launcher once the page is scrolled to its end.
   */
  static readonly clearance = 'calc(64px + var(--ui-space-6) + var(--ui-space-4) + env(safe-area-inset-bottom))';
  private ownsClearance = false;

  private setClearance(on: boolean, value = UiChatWidget.clearance): void {
    if (typeof document === 'undefined' || (!on && !this.ownsClearance)) return;
    this.ownsClearance = on;
    const root = document.documentElement.style;
    if (on) root.setProperty('--ui-chat-clearance', value);
    else root.removeProperty('--ui-chat-clearance');
  }

  constructor() {
    this.measure();
    uiCloseOnBack(() => this.closeOnBack() && this.open(), () => this.setOpen(false));
    if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
      const root = document.documentElement;
      const read = () => this.barHeight.set(parseFloat(root.style.getPropertyValue('--ui-assistance-bar-height')) || 0);
      read();
      const watch = new MutationObserver(read);
      watch.observe(root, { attributes: true, attributeFilter: ['style'] });
      inject(DestroyRef).onDestroy(() => watch.disconnect());
    }
    effect(() => {
      const bottom = this.insets().bottom;
      const usual = bottom === undefined && this.size() === 'md';
      const gap = bottom === undefined ? 'var(--ui-space-6)' : `${bottom}px`;
      this.setClearance(!this.hidden(), usual ? undefined : `calc(${this.bubble()}px + ${gap} + var(--ui-space-4) + env(safe-area-inset-bottom))`);
    });
    effect(() => {
      const isOpen = this.open();
      if (isOpen === this.wasOpen) return;
      this.wasOpen = isOpen;
      if (isOpen) {
        // Opened from elsewhere on the page after the bubble was dismissed: bring the bubble back to its corner,
        // so the panel opens beside a bubble instead of floating where the bubble was dropped.
        if (this.hidden()) {
          this.hidden.set(false);
          this.headSide.set(null);
          this.headY.set(null);
        }
        this.pinned = true;
        queueMicrotask(() => {
          this.panel()?.nativeElement.focus();
          this.syncObserver();
          const el = this.log()?.nativeElement;
          if (el) el.scrollTop = el.scrollHeight;
        });
      } else {
        this.observer?.disconnect();
        this.resizing?.disconnect();
        queueMicrotask(() => this.launch()?.nativeElement.focus());
      }
    });
  }

  ngOnDestroy(): void {
    this.setClearance(false);
    this.observer?.disconnect();
    this.resizing?.disconnect();
  }

  /** The bubble's centre is in the upper half of the window, so the panel hangs below it rather than above. */
  protected opensDown(): boolean {
    return this.head().y + this.bubble() / 2 < this.win().h / 2;
  }

  private panelHeight(): number {
    return Math.min(600, this.win().h - 112 - this.panelTrim());
  }

  /**
   * The draggable panel stacks above (or, from a bubble near the top, below) the bubble with their outer edges
   * lined up, like the docked launcher, when that fits in the window; otherwise it opens beside the bubble.
   */
  protected stacked(): boolean {
    const y = this.head().y;
    const { top = EDGE, bottom = EDGE } = this.insets();
    return this.opensDown()
      ? y + this.bubble() + 12 + this.panelHeight() <= this.win().h - bottom
      : y - 12 - this.panelHeight() >= top;
  }

  protected panelLeft(): number {
    return this.stacked() ? this.head().x : this.head().x + this.bubble() + 12;
  }

  protected panelRight(): number {
    return this.stacked() ? this.win().w - this.head().x - this.bubble() : this.win().w - this.head().x + 12;
  }

  /**
   * Top edge of the draggable panel. Stacked: just below or above the bubble. Beside: level with the bubble's
   * top when opening down, with its bottom when opening up. Then clamped so the whole panel stays between the insets.
   */
  protected panelTop(): number {
    const height = this.panelHeight();
    const y = this.head().y;
    const { top = EDGE, bottom = EDGE } = this.insets();
    const wanted = this.stacked()
      ? this.opensDown()
        ? y + this.bubble() + 12
        : y - 12 - height
      : this.opensDown()
        ? y
        : y + this.bubble() - height;
    return Math.min(Math.max(top, wanted), Math.max(top, this.win().h - height - bottom));
  }

  private syncObserver(): void {
    const el = this.log()?.nativeElement;
    if (!el || typeof MutationObserver === 'undefined') return;
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => this.autoscroll());
    this.observer.observe(el, { childList: true, subtree: true });
    // The phone's keyboard or a growing composer makes the log shorter: its newest message stays in view.
    if (typeof ResizeObserver === 'undefined') return;
    this.resizing?.disconnect();
    this.resizing = new ResizeObserver(() => this.autoscroll());
    this.resizing.observe(el);
  }

  /**
   * Whether the log was showing its newest message before the latest change. Measured on scroll, not after a
   * message arrives: a long reply grows the log past any "near the bottom" margin, which used to leave the reply
   * cut off under the composer.
   */
  private pinned = true;

  protected logScrolled(): void {
    const el = this.log()?.nativeElement;
    if (el) this.pinned = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  }

  private autoscroll(): void {
    const el = this.log()?.nativeElement;
    if (el && this.pinned) {
      queueMicrotask(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }

  protected setOpen(v: boolean): void {
    this.open.set(v);
  }

  /** Only with focus in the chat: Escape anywhere else on the page belongs to the page. */
  protected escape(e: Event): void {
    if (!this.open() || e.defaultPrevented) return;
    e.stopPropagation();
    this.setOpen(false);
  }

  protected dismissTeaser(): void {
    this.teaserGone.set(true);
    this.teaserDismissed.emit();
  }

  protected launchClick(e: MouseEvent): void {
    if (this.moved) {
      e.preventDefault();
      this.moved = false;
      return;
    }
    this.setOpen(!this.open());
  }

  protected down(e: PointerEvent): void {
    if (this.launcher() !== 'draggable') return;
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture?.(e.pointerId);
    this.measure();
    const h = this.head();
    this.start = { x: e.clientX, y: e.clientY, hx: h.x, hy: h.y, t: performance.now() };
    this.moved = false;
  }

  protected move(e: PointerEvent): void {
    if (!this.start) return;
    const dx = e.clientX - this.start.x;
    const dy = e.clientY - this.start.y;
    if (Math.hypot(dx, dy) > 5) {
      this.dragging.set(true);
      this.moved = true;
    }
    if (!this.dragging()) return;
    const b = this.bounds();
    this.dragAt.set({
      x: Math.max(b.left - 8, Math.min(b.right + 8, this.start.hx + dx)),
      y: Math.max(b.top - 8, Math.min(b.bottom + 8, this.start.hy + dy)),
    });
  }

  protected up(e: PointerEvent): void {
    if (!this.start) return;
    const h = this.head();
    const { w, h: ht } = this.win();
    const half = this.bubble() / 2;
    if (this.dragging() && this.dismissible() && Math.hypot(h.x + half - w / 2, h.y + half - (ht - 56 - (this.insets().bottom ?? 0))) < 56) {
      this.hidden.set(true);
      this.dismissed.emit();
    } else if (this.dragging()) {
      const velocity = (e.clientX - this.start.x) / Math.max(1, performance.now() - this.start.t);
      this.rest(Math.abs(velocity) > 0.5 ? (velocity < 0 ? 'left' : 'right') : h.x + half < w / 2 ? 'left' : 'right', h.y);
    }
    this.dragAt.set(null);
    this.dragging.set(false);
    this.start = undefined;
  }

  protected launcherKey(e: KeyboardEvent): void {
    if (this.launcher() !== 'draggable' || !e.altKey || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const b = this.bounds();
    const side = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : this.headOnLeft() ? 'left' : 'right';
    this.rest(side, e.key === 'ArrowUp' ? b.top : e.key === 'ArrowDown' ? b.bottom : this.head().y);
  }

  /** Puts the bubble on a side at a height, inside the insets, and says where. */
  private rest(side: 'left' | 'right', y: number): void {
    const b = this.bounds();
    const inside = Math.min(Math.max(b.top, y), b.bottom);
    this.headSide.set(side);
    this.headY.set(inside);
    this.positionChange.emit({ x: side === 'left' ? b.left : b.right, y: inside });
  }
}
