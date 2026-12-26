import {
  Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, effect, inject, input, model, output, signal, untracked, viewChild,
} from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import type { IconSvgObject } from '@hugeicons/angular';
import PlusSignIcon from '@hugeicons/core-free-icons/PlusSignIcon';
import { UI_CONFIG, UiTourAnchor } from '@zouriel/ui';
import { uiAfterBack, uiCloseOnBack } from '@zouriel/ui/behaviors';
import { UiBlobSpring, uiBlobRise, uiBlobStepsPath } from '@zouriel/ui/dialog';

/** One choice in the blob a `ui-bottom-nav` item with `actions` opens. */
export interface UiBottomNavAction {
  label: string;
  value: string;
  /** A HugeIcons icon, or a short string, as on the item itself. */
  icon?: string | IconSvgObject;
  /** A short line under the label. */
  description?: string;
}

/** What `(action)` reports: the item that was open and the choice made in it. */
export interface UiBottomNavActionEvent {
  item: string;
  action: string;
}

/**
 * The room a `floating` bar takes at the bottom of the screen, as a CSS length: pad the end of a page, or lift a
 * toast or a button, by this much.
 */
export const UI_BOTTOM_NAV_FLOATING_SPACE = 'calc(68px + env(safe-area-inset-bottom))';

export interface UiBottomNavItem {
  label: string;
  value: string;
  /**
   * A HugeIcons icon, or a short string (an emoji, a letter) for the simplest cases.
   *
   * <p>It used to be a string only, which meant the icon was whatever glyph the reader's font
   * happened to have. Most of them do not have one for U+23FB POWER SYMBOL, so a perfectly working
   * sign-out button rendered as an empty box and read as broken. A real icon draws the same
   * everywhere, and inherits `currentColor` so it still follows the active state.</p>
   */
  icon?: string | IconSvgObject;
  badge?: string | number;
  /** A tour anchor id (`uiTourAnchor`) for this destination's button, so a tour step can point at it. */
  anchor?: string;
  /**
   * Choices this item opens instead of being a destination: pressing it leaves `active` alone and grows a blob
   * up out of the button with these in it. The one chosen comes out of `(action)`.
   */
  actions?: UiBottomNavAction[];
}

/** Corner radius of the card, the concave joins, and the space between bar and card, in px. */
const RADIUS = 20;
const FILLET = 14;
const GAP = 18;
/** The widest the neck gets, the least shoulder the card has beside it, and how far the card stays from the sides of the window. */
const NECK = 60;
const SHOULDER = 16;
const MARGIN = 12;
/** Length of the fade under reduced motion, in seconds. */
const FADE = 0.14;

let nextId = 0;

/**
 * `ui-bottom-nav` — mobile-style bottom navigation bar (glass-capable). A `<nav>` of buttons; the
 * active one carries `aria-current="page"`. (It used to claim `role="tablist"` without tab panels or
 * arrow-key handling, which told screen readers it was something it was not.)
 *
 * An item with `actions` is a menu button: a blob grows up out of it, one shape with the bar, holding the
 * choices. A second press, a press outside, Escape and the browser's Back close it.
 *
 * `floating` makes it a pill that floats over the page at the bottom of the window, see-through whatever
 * `glass` says; the page scrolls behind it (`UI_BOTTOM_NAV_FLOATING_SPACE` is the room to leave).
 */
@Component({
  selector: 'ui-bottom-nav',
  imports: [HugeiconsIconComponent, UiTourAnchor],
  host: { '[class.floating]': 'floating()', '[class.raised]': '!!shown()' },
  template: `
    <div #wrap class="wrap" [class.glass]="glass() && !floating()" [class.pill]="floating()">
      @if (shown()) {
        <div #shade class="shade" aria-hidden="true"><svg><path #shadePath /></svg></div>
        <div #skin class="skin" aria-hidden="true"></div>
        <svg #lines class="lines" aria-hidden="true" focusable="false">
          @if (rim()) {
            <defs>
              <!-- The glass rim of the bar (--ui-glass-highlight), carried round the whole shape: the box inside the
                   border, less the same box 1px smaller (edge) or 1px lower (top). -->
              <mask [attr.id]="uid + '-edge'" maskUnits="userSpaceOnUse" x="-20" y="-20" width="4000" height="4000">
                <path class="m-ring" /><path class="m-out" />
              </mask>
              <mask [attr.id]="uid + '-top'" maskUnits="userSpaceOnUse" x="-20" y="-20" width="4000" height="4000">
                <path class="m-in" /><path class="m-low" transform="translate(0 1)" /><path class="m-out" />
              </mask>
            </defs>
            <rect class="r-edge" x="0" y="0" width="100%" height="100%" [attr.mask]="'url(#' + uid + '-edge)'" />
            <rect class="r-top" x="0" y="0" width="100%" height="100%" [attr.mask]="'url(#' + uid + '-top)'" />
          }
          <path class="line" />
        </svg>
      }
      <nav #bar class="bn" [attr.aria-label]="label() || null">
        @for (item of items(); track item.value) {
          <button type="button" class="item" [uiTourAnchor]="item.anchor" [class.active]="item.value === active()"
                  [class.open]="item.value === openValue()" [attr.data-value]="item.value"
                  [attr.aria-haspopup]="item.actions?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.actions?.length ? item.value === openValue() : null"
                  [attr.aria-controls]="item.actions?.length && item.value === shown()?.value ? uid + '-menu' : null"
                  [attr.aria-current]="item.value === active() ? 'page' : null" (click)="press(item)">
            <span class="icon" aria-hidden="true">
              @if (item.actions?.length) {
                <span class="turn own">
                  @if (isSvg(item.icon)) {
                    <hugeicons-icon [icon]="item.icon" [size]="iconSize()" [strokeWidth]="1.8" />
                  } @else {
                    {{ item.icon }}
                  }
                </span>
                <span class="turn cross"><hugeicons-icon [icon]="plus" [size]="iconSize()" [strokeWidth]="1.8" /></span>
              } @else if (isSvg(item.icon)) {
                <hugeicons-icon [icon]="item.icon" [size]="iconSize()" [strokeWidth]="1.8" />
              } @else {
                {{ item.icon }}
              }
              @if (item.badge) { <span class="badge">{{ item.badge }}</span> }
            </span>
            <span class="label">{{ item.label }}</span>
          </button>
        }
      </nav>
      @if (shown(); as item) {
        <div #menu class="menu" role="menu" [id]="uid + '-menu'" [attr.aria-label]="item.label"
             [attr.inert]="openValue() === null ? '' : null" (keydown)="menuKey($event)">
          @for (a of item.actions; track a.value; let i = $index) {
            <button type="button" class="opt" role="menuitem" tabindex="-1" [attr.aria-label]="a.label"
                    [attr.aria-describedby]="a.description ? uid + '-d' + i : null" (click)="choose(item, a)">
              @if (a.icon) {
                <span class="opt-icon" aria-hidden="true">
                  @if (isSvg(a.icon)) {
                    <hugeicons-icon [icon]="a.icon" [size]="22" [strokeWidth]="1.8" />
                  } @else {
                    {{ a.icon }}
                  }
                </span>
              }
              <span class="opt-text">
                <span class="opt-label">{{ a.label }}</span>
                @if (a.description) { <span class="opt-desc" [id]="uid + '-d' + i">{{ a.description }}</span> }
              </span>
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    /* A pill over the page, the same size on a phone and a wide screen, clear of the home indicator. */
    :host(.floating) { position: fixed; left: 50%; bottom: calc(12px + env(safe-area-inset-bottom)); transform: translateX(-50%);
      box-sizing: border-box; width: min(380px, calc(100% - 24px)); z-index: calc(var(--ui-z-docked) + 10); pointer-events: auto; }
    :host(.floating.raised) { z-index: var(--ui-z-popover); }
    /* The surface, shared by the bar at rest and by the shape that takes its place while a blob is open. */
    .wrap { position: relative; --_bg: var(--ui-color-surface); --_line: var(--ui-color-border); --_glass: none; --_rim: 0 0 transparent;
      --_shade: color-mix(in srgb, black 18%, transparent); }
    :host(.raised) .wrap { z-index: var(--ui-z-popover); }
    .wrap.glass { --_bg: var(--ui-glass-bg); --_line: var(--ui-glass-border); --_glass: blur(var(--ui-glass-blur)); --_rim: var(--ui-glass-highlight); }
    .wrap.pill { --_bg: color-mix(in srgb, var(--ui-color-bg) 85%, transparent); --_glass: blur(10px); --_rim: var(--ui-glass-highlight); }
    .bn { position: relative; display: flex; align-items: stretch; height: 56px; background: var(--ui-color-surface);
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); overflow: hidden; font-family: var(--ui-font-default); line-height: 1.35;
      padding-bottom: env(safe-area-inset-bottom); }
    .glass > .bn, .pill > .bn { background: var(--_bg); backdrop-filter: var(--_glass); border-color: var(--_line); box-shadow: var(--_rim); }
    .pill > .bn { box-sizing: border-box; border-radius: 999px; padding-bottom: 0; box-shadow: var(--_rim), 0 8px 28px var(--_shade); }
    /* While a blob is open the bar draws nothing of its own: one shape carries both, so there is no seam. */
    .wrap.lifted > .bn { background: transparent; backdrop-filter: none; border-color: transparent; box-shadow: none; }
    .item { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      min-width: 0; padding: 0 var(--ui-space-1); background: none; border: none; cursor: pointer; color: var(--ui-color-text-muted); font: inherit;
      touch-action: manipulation; -webkit-tap-highlight-color: transparent;
      transition: color var(--ui-motion-fast) var(--ui-ease-standard), background var(--ui-motion-fast) var(--ui-ease-standard); }
    .item:hover { color: var(--ui-color-text); background: var(--ui-color-surface-hover); }
    /* The current page's icon follows its colour; the others take --ui-color-icon. */
    .item.active { color: var(--ui-color-primary); --ui-color-icon: currentColor; }
    /* The bar clips its overflow, so the ring sits inside the item. */
    .item:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); }
    /* Flex so a drawn icon sits on the text baseline the same way a glyph did. */
    .icon { position: relative; display: inline-flex; align-items: center; justify-content: center; font-size: calc(18px * var(--ui-font-scale)); }
    .badge { position: absolute; top: -6px; inset-inline-end: -10px; min-width: 16px; height: 16px; padding: 0 var(--ui-space-1); box-sizing: border-box;
      background: var(--ui-color-danger); color: var(--ui-color-danger-contrast); --ui-color-icon: currentColor; border-radius: var(--ui-radius-pill);
      font-size: 11px; font-weight: 600; line-height: 16px; text-align: center; font-variant-numeric: tabular-nums; }
    .label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }

    /* The item's own icon turns into a close cross. A plus and the cross are the same strokes, so a plus just turns. */
    .item.open { color: var(--ui-color-primary); --ui-color-icon: currentColor; background: none; }
    .turn { display: inline-flex; transition: transform var(--ui-motion-slow) var(--ui-ease-standard), opacity var(--ui-motion-base) var(--ui-ease-standard); }
    .cross { position: absolute; inset: 0; align-items: center; justify-content: center; opacity: 0; }
    .item.open .turn { transform: rotate(45deg); }
    .item.open .own { opacity: 0; }
    .item.open .cross { opacity: 1; }

    .skin, .lines, .shade, .shade svg { position: absolute; pointer-events: none; }
    .skin { background: var(--_bg); backdrop-filter: var(--_glass); }
    /* The floating bar's shadow (a blur of 28px is a deviation of 14), drawn by itself so the shape's edge stays clean. */
    .shade svg { top: 8px; left: 0; width: 100%; height: 100%; overflow: visible; filter: blur(14px); fill: var(--_shade); }
    .lines { overflow: visible; fill: none; }
    .line { stroke: var(--_line); stroke-width: 2; }
    .r-edge { fill: var(--ui-glass-highlight-edge); }
    .r-top { fill: var(--ui-glass-highlight-top); }
    .m-in { fill: white; }
    .m-ring { stroke: white; stroke-width: 4; }
    .m-out { stroke: black; stroke-width: 2; }
    .m-low { fill: black; stroke: white; stroke-width: 2; }

    .menu { position: absolute; box-sizing: border-box; width: max-content; min-width: min(208px, calc(100vw - 24px)); max-width: min(320px, calc(100vw - 24px));
      padding: var(--ui-space-2); overflow-y: auto; overscroll-behavior: contain; opacity: 0;
      font-family: var(--ui-font-default); line-height: 1.35; }
    .opt { display: flex; align-items: center; gap: var(--ui-space-3); box-sizing: border-box; width: 100%; min-height: 56px; margin: 0;
      padding: var(--ui-space-2) var(--ui-space-3); border: none; border-radius: 12px; background: none; color: var(--ui-color-text);
      font: inherit; text-align: start; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard); }
    .opt:active { background: var(--ui-color-surface-hover); }
    /* Not on a touch screen, where hover stays wherever the last tap was. */
    @media (hover: hover) { .opt:hover { background: var(--ui-color-surface-hover); } }
    .opt:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); }
    .opt-icon { flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: 22px; color: var(--ui-color-primary);
      --ui-color-icon: currentColor; font-size: calc(18px * var(--ui-font-scale)); }
    .opt-text { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
    .opt-label { font-size: var(--ui-font-size-md); font-weight: 600; }
    .opt-desc { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    @media (prefers-reduced-motion: reduce) {
      .turn { transition: opacity var(--ui-motion-fast) linear; }
    }
  `,
})
export class UiBottomNav {
  private config = inject(UI_CONFIG);
  items = input<UiBottomNavItem[]>([]);
  active = model<string>('');
  /** Accessible name for the <nav>. Set it when the page has more than one navigation landmark. */
  label = input<string>();
  glass = input<boolean>(this.config.glass);
  /** Drawn-icon size in px. Ignored by string icons, which follow `.icon`'s font-size. */
  iconSize = input<number>(22);
  /** A pill floating over the page at the bottom of the window, instead of a bar placed by the page. */
  floating = input(false);
  /** One of an item's `actions` was chosen; the blob has closed. */
  action = output<UiBottomNavActionEvent>();

  protected readonly uid = `ui-bn-${++nextId}`;
  protected readonly plus = PlusSignIcon as unknown as IconSvgObject;
  /** The item whose blob is open. */
  protected readonly openValue = signal<string | null>(null);
  /** The item whose blob is drawn: it outlasts `openValue` while the blob closes. */
  private readonly shownValue = signal<string | null>(null);
  protected readonly shown = computed(() => {
    const v = this.shownValue();
    return v === null ? null : this.items().find((i) => i.value === v && i.actions?.length) ?? null;
  });
  protected readonly rim = signal(false);

  private readonly wrap = viewChild.required<ElementRef<HTMLElement>>('wrap');
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly skin = viewChild<ElementRef<HTMLElement>>('skin');
  private readonly shade = viewChild<ElementRef<HTMLElement>>('shade');
  private readonly shadePath = viewChild<ElementRef<SVGPathElement>>('shadePath');
  private readonly lines = viewChild<ElementRef<SVGSVGElement>>('lines');
  private readonly injector = inject(Injector);
  private readonly doc = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.ownerDocument;

  private spring = new UiBlobSpring();
  private reduced = false;
  private frame = 0;
  private lastFrame = 0;
  private box: { width: number; height: number; radius: number; neckLeft: number; neckRight: number; cardLeft: number; cardWidth: number; cardHeight: number } | null = null;
  private observer: ResizeObserver | null = null;
  private unlisten: (() => void) | null = null;
  private unswallow: (() => void) | null = null;

  constructor() {
    uiCloseOnBack(() => this.openValue() !== null, () => this.close(true));
    // The open item was taken away, or lost its actions.
    effect(() => {
      if (this.shownValue() === null || this.shown()) return;
      untracked(() => { this.close(false); this.gone(); });
    });
    inject(DestroyRef).onDestroy(() => {
      this.unlisten?.();
      this.unswallow?.();
      this.observer?.disconnect();
      if (this.frame) cancelAnimationFrame(this.frame);
    });
  }

  protected press(item: UiBottomNavItem): void {
    if (!item.actions?.length) {
      this.close(false);
      this.active.set(item.value);
    } else if (this.openValue() === item.value) {
      this.close(true);
    } else {
      this.open(item.value);
    }
  }

  protected choose(item: UiBottomNavItem, action: UiBottomNavAction): void {
    if (this.openValue() === null) return;
    this.close(true);
    // Reported once the entry Back uses is out of the history, so an app that goes to a page doesn't race it.
    afterNextRender(() => uiAfterBack(() => this.action.emit({ item: item.value, action: action.value })), { injector: this.injector });
  }

  protected menuKey(e: KeyboardEvent): void {
    const options = this.options();
    const at = options.indexOf(this.doc.activeElement as HTMLElement);
    let next: number;
    switch (e.key) {
      case 'ArrowDown': next = (at + 1) % options.length; break;
      case 'ArrowUp': next = at <= 0 ? options.length - 1 : at - 1; break;
      case 'Home': next = 0; break;
      case 'End': next = options.length - 1; break;
      // The browser's own Tab then moves on from the button.
      case 'Tab': this.close(true); return;
      default: return;
    }
    e.preventDefault();
    options[next]?.focus();
  }

  private options(): HTMLElement[] {
    return Array.from(this.menu()?.nativeElement.querySelectorAll<HTMLElement>('.opt') ?? []);
  }

  private open(value: string): void {
    // Another item's blob still closing: this one starts from the bar.
    if (this.shownValue() !== value) this.spring = new UiBlobSpring();
    this.openValue.set(value);
    this.shownValue.set(value);
    this.reduced = !!this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.aim(1);
    this.listen();
    afterNextRender(() => {
      if (this.openValue() !== value) return;
      if (typeof ResizeObserver === 'function' && !this.observer) {
        this.observer = new ResizeObserver(() => { this.measure(); this.draw(); });
        this.observer.observe(this.bar().nativeElement);
        this.observer.observe(this.menu()!.nativeElement);
      }
      this.measure();
      this.draw();
      this.options()[0]?.focus({ preventScroll: true });
      this.run();
    }, { injector: this.injector });
  }

  /** `refocus` puts focus back on the button; focus that is still in the blob goes there anyway. */
  private close(refocus: boolean): void {
    const value = this.openValue();
    if (value === null) return;
    this.unlisten?.();
    this.unlisten = null;
    const inside = !!this.menu()?.nativeElement.contains(this.doc.activeElement);
    this.openValue.set(null);
    this.aim(0);
    if (refocus || inside) this.button(value)?.focus({ preventScroll: true });
    this.run();
  }

  private button(value: string): HTMLElement | undefined {
    return Array.from(this.bar().nativeElement.querySelectorAll<HTMLElement>('.item')).find((b) => b.dataset['value'] === value);
  }

  private listen(): void {
    this.unlisten?.();
    const down = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (this.bar().nativeElement.contains(t) || this.menu()?.nativeElement.contains(t)) return;
      this.close(false);
      this.swallowClick();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      this.close(true);
    };
    this.doc.addEventListener('pointerdown', down, true);
    this.doc.addEventListener('keydown', key, true);
    this.unlisten = () => {
      this.doc.removeEventListener('pointerdown', down, true);
      this.doc.removeEventListener('keydown', key, true);
    };
  }

  /** The press that closes the blob does only that: what lies under it isn't clicked as well. */
  private swallowClick(): void {
    this.unswallow?.();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const click = (e: Event) => { e.preventDefault(); e.stopPropagation(); this.unswallow?.(); };
    const stop = () => this.unswallow?.();
    const up = () => { timer = setTimeout(stop, 400); };
    const pairs: [string, (e: Event) => void][] = [['click', click], ['pointerup', up], ['pointercancel', stop], ['pointerdown', stop]];
    // The pointerdown being handled now is already past the document's capture listeners being added here.
    for (const [type, fn] of pairs) this.doc.addEventListener(type, fn, true);
    this.unswallow = () => {
      clearTimeout(timer);
      for (const [type, fn] of pairs) this.doc.removeEventListener(type, fn, true);
      this.unswallow = null;
    };
  }

  /** Points the spring at open or closed, keeping its place and speed so it can turn round half way. */
  private aim(target: 0 | 1): void {
    const s = target ? new UiBlobSpring() : new UiBlobSpring(620, 48);
    s.value = this.spring.value;
    s.velocity = this.spring.velocity;
    s.target = target;
    this.spring = s;
  }

  private run(): void {
    if (this.frame) return;
    if (typeof requestAnimationFrame !== 'function') {
      this.spring.value = this.spring.target;
      this.spring.velocity = 0;
      this.settle();
      return;
    }
    this.lastFrame = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    const dt = this.lastFrame ? (now - this.lastFrame) / 1000 : 1 / 60;
    this.lastFrame = now;
    const s = this.spring;
    if (this.reduced) {
      const left = s.target - s.value;
      s.value = Math.abs(left) <= dt / FADE ? s.target : s.value + Math.sign(left) * (dt / FADE);
      s.velocity = 0;
    } else {
      s.step(dt);
      // The end of a close is under a pixel: done.
      if (s.target === 0 && s.value < 0.004) { s.value = 0; s.velocity = 0; }
    }
    if (s.resting) {
      this.frame = 0;
      this.settle();
      return;
    }
    this.draw();
    this.frame = requestAnimationFrame(this.tick);
  };

  private settle(): void {
    if (this.spring.target === 0) this.gone();
    else this.draw();
  }

  /** Closed: the bar draws itself again. */
  private gone(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.observer?.disconnect();
    this.observer = null;
    this.spring = new UiBlobSpring();
    this.box = null;
    this.lift(false);
    // The shape's elements go with the next render; until then it must not lie over the bar.
    for (const el of [this.skin(), this.shade(), this.lines(), this.menu()]) el?.nativeElement.style.setProperty('display', 'none');
    this.shownValue.set(null);
  }

  private measure(): void {
    const value = this.shownValue();
    const bar = this.bar().nativeElement;
    const menu = this.menu()?.nativeElement;
    const button = value === null ? undefined : this.button(value);
    if (!menu || !button) return;
    const b = bar.getBoundingClientRect();
    const t = button.getBoundingClientRect();
    const style = getComputedStyle(bar);
    menu.style.maxHeight = `${Math.max(120, b.top - GAP - MARGIN)}px`;
    const cardWidth = menu.offsetWidth;
    const cardHeight = menu.offsetHeight;
    const view = this.doc.documentElement.clientWidth;
    const mid = (t.left + t.right) / 2;
    const cardLeft = Math.max(MARGIN, Math.min(mid - cardWidth / 2, view - MARGIN - cardWidth)) - b.left;
    const neck = Math.min(NECK, t.width);
    const x = mid - b.left;
    let neckLeft = Math.max(x - neck / 2, cardLeft, 0);
    let neckRight = Math.min(x + neck / 2, cardLeft + cardWidth, b.width);
    // Too little shoulder to round (the first and last buttons): the card's side runs straight down into the bar.
    if (neckLeft - cardLeft < SHOULDER && cardLeft >= 0) neckLeft = cardLeft;
    if (cardLeft + cardWidth - neckRight < SHOULDER && cardLeft + cardWidth <= b.width) neckRight = cardLeft + cardWidth;
    this.box = {
      width: b.width, height: b.height, radius: parseFloat(style.borderTopLeftRadius) || 0,
      neckLeft, neckRight,
      cardLeft, cardWidth, cardHeight,
    };
    menu.style.left = `${cardLeft}px`;
    menu.style.top = `${-(GAP + cardHeight)}px`;
    const edge = style.getPropertyValue('--ui-glass-highlight-edge').trim();
    this.rim.set((this.glass() || this.floating()) && !!edge && edge !== 'transparent');
  }

  private draw(): void {
    const m = this.box;
    const menu = this.menu()?.nativeElement;
    const skin = this.skin()?.nativeElement;
    const shade = this.shade()?.nativeElement;
    const lines = this.lines()?.nativeElement;
    if (!m || !menu || !skin || !shade || !lines || m.width <= 0) return;
    const v = this.spring.value;
    const p = this.reduced ? 1 : v;
    const { steps, card } = uiBlobRise({
      barWidth: m.width, barHeight: m.height, barRadius: m.radius, neckLeft: m.neckLeft, neckRight: m.neckRight,
      cardLeft: m.cardLeft, cardRight: m.cardLeft + m.cardWidth, cardHeight: m.cardHeight, gap: GAP, progress: p, radius: RADIUS, fillet: FILLET,
    });
    // One box for every layer: the bar, and all the card can reach when the spring overshoots.
    const x = Math.min(0, m.cardLeft) - 1;
    const y = -(GAP + m.cardHeight) * 1.2;
    const w = Math.max(m.width, m.cardLeft + m.cardWidth) + 1 - x;
    const h = m.height - y;
    const d = uiBlobStepsPath(steps, -x, -y);
    for (const el of [skin, shade, lines]) {
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      // Under reduced motion the finished shape fades in over the bar.
      el.style.opacity = this.reduced ? String(v) : '';
    }
    skin.style.clipPath = lines.style.clipPath = `path("${d}")`;
    // Only what falls outside the shape: a see-through surface must not show its own shadow.
    shade.style.clipPath = `path(evenodd, "M-90 -90H${w + 90}V${h + 90}H-90Z${d}")`;
    if (!this.floating() && !this.reduced) shade.style.opacity = String(Math.min(1, v));
    this.shadePath()?.nativeElement.setAttribute('d', d);
    lines.querySelectorAll('path').forEach((el) => el.setAttribute('d', d));
    const top = -(GAP + m.cardHeight);
    const inset = [card.top - top, m.cardLeft + m.cardWidth - card.right, -GAP - card.bottom, card.left - m.cardLeft].map((i) => `${Math.max(0, i).toFixed(2)}px`);
    menu.style.clipPath = `inset(${inset.join(' ')} round ${card.radius.toFixed(2)}px)`;
    // The choices come in just after the shape has room for them.
    menu.style.opacity = String(this.reduced ? v : Math.max(0, Math.min(1, (v - 0.45) / 0.45)));
    this.lift(!this.reduced || v >= 1);
  }

  /** Hands the bar's surface to the shape and back, in the same frame the shape is drawn. */
  private lift(on: boolean): void {
    this.wrap().nativeElement.classList.toggle('lifted', on);
  }

  /**
   * A HugeIcons icon is an array of [tag, attributes] pairs; a legacy icon is a string. Narrowing on
   * the shape rather than on a flag keeps both spellings working with no migration.
   */
  protected isSvg(icon: string | IconSvgObject | undefined): icon is IconSvgObject {
    return Array.isArray(icon);
  }
}
