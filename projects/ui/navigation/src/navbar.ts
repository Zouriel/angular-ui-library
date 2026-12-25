import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import Menu01Icon from '@hugeicons/core-free-icons/Menu01Icon';
import { UI_CONFIG, injectUiStrings } from '@zouriel/ui';
import { UiDrawer } from '@zouriel/ui/dialog';
import { UiScrollFade } from '@zouriel/ui/behaviors';
import { observeFit } from './fit';

/**
 * `ui-navbar` — top navigation surface (glass-capable). Slots:
 * `[navbar-brand]`, default (center/links), `[navbar-actions]`, and `[navbar-drawer]` (the menu
 * drawer's content, only with `menu`).
 *
 * Site header options (0.117.0):
 * - `overlay`: the bar lies over the first thing on the page (a photo hero) and is transparent there,
 *   with white text (a primary button turns white with brand-coloured text); it turns solid once the page scrolls past `overlayThreshold`, while the menu is
 *   open, and always under `prefers-reduced-transparency` or forced colours. The bar takes no room,
 *   so the hero starts at the top of the page; give the hero top padding for the bar
 *   (`--ui-navbar-height`).
 * - `navCase="upper"`: links in small upper case with the theme's `--ui-nav-letter-spacing` and
 *   `--ui-nav-font-size` (Dhivehi keeps its own case and no tracking). The link marked
 *   `aria-current="page"` is underlined (only in this mode, so bars in the default case keep the
 *   current link's own styling).
 * - `width="page"`: the bar runs edge to edge with its content on the page column
 *   (`--ui-page-max-width`, `--ui-page-gutter`), so it lines up with the page below it (0.120.0).
 *   In `navCase="upper"` links are not underlined until hovered, except the current one.
 * - `menu`: below 64rem the links hide and a menu button opens a drawer from the end side (focus
 *   trapped, Escape and the scrim close it) with the `[navbar-drawer]` content. Links in the drawer
 *   close it when followed.
 * - `menuLayout="fullscreen"` (with `menu`, 0.129.0): the menu covers the whole screen instead of sliding in a
 *   side drawer; pair it with `ui-nav-rows` for large rows with chevrons.
 * - `menuWhen="overflow"` (with `menu`, 0.128.10): instead of the fixed 64rem switch, the bar is the full
 *   one-line bar while the brand, every link (never wrapped) and the actions fit, and the menu otherwise,
 *   measured live, so wider labels (another language) switch it sooner. No half state between the two.
 *
 *   <ui-navbar [sticky]="true" [overlay]="onHero()" navCase="upper" [menu]="true">
 *     <a navbar-brand href="/">Site</a>
 *     <ui-link href="/services" aria-current="page">Services</ui-link>
 *     <span navbar-actions>…</span>
 *     <nav navbar-drawer>…</nav>
 *   </ui-navbar>
 */
@Component({
  selector: 'ui-navbar',
  imports: [HugeiconsIconComponent, UiDrawer, UiScrollFade],
  // Sticky belongs on the host. A sticky element is confined to its parent's box, and the parent
  // here is the host, which is exactly the bar's own height: the bar would scroll away with it and
  // never stick to anything. Hosts are laid out by the page, so this is the element that can.
  host: {
    '[class.ui-navbar-sticky]': 'sticky()',
    '[class.ui-navbar-overlay]': 'overlay()',
  },
  template: `
    @if (stripe()) {
      <div class="stripe" aria-hidden="true"></div>
    }
    <nav
      class="ui-navbar"
      [attr.aria-label]="label() || null"
      [class.glass]="glass() && !transparent()"
      [class.no-radius]="!radius() || overlay()"
      [class.transparent]="transparent()"
      [class.solid]="overlay() && !transparent()"
      [class.upper]="navCase() === 'upper'"
      [class.page]="width() === 'page'"
      [class.has-menu]="menu()"
      [class.fit]="menu() && menuWhen() === 'overflow'"
      [class.collapsed]="menu() && menuWhen() === 'overflow' && overflowing()"
      #bar
    >
      <div class="brand"><ng-content select="[navbar-brand]" /></div>
      <div
        class="links"
        #links
        [class.end]="linksAlign() === 'end'"
        [class.center]="linksAlign() === 'center'"
        uiScrollFade
        [uiScrollFadeSize]="32"
      >
        <ng-content />
      </div>
      <div class="actions">
        <ng-content select="[navbar-actions]" />
        @if (menu()) {
          <button
            type="button"
            class="menu-btn"
            [attr.aria-expanded]="menuOpen()"
            [attr.aria-label]="menuLabel() || strings.menu"
            (click)="menuOpen.set(true)"
          >
            <hugeicons-icon [icon]="menuIcon" [size]="22" [strokeWidth]="1.6" aria-hidden="true" />
          </button>
        }
      </div>
    </nav>
    @if (menu()) {
      <ui-drawer
        [(open)]="menuOpen"
        side="end"
        [size]="menuLayout() === 'fullscreen' ? 'full' : 'default'"
        [title]="menuLabel() || strings.menu"
      >
        <div class="drawer-body" (click)="closeOnLink($event)">
          <ng-content select="[navbar-drawer]" />
        </div>
      </ui-drawer>
    }
  `,
  styles: `
    /* The theme's brand colour, kept for primary buttons over the photo (their fill turns white there). */
    :host {
      display: block;
      --navbar-brand: var(--ui-color-primary);
    }
    .stripe {
      height: var(--ui-brand-stripe-height);
      background: var(--ui-brand-stripe);
    }
    .ui-navbar {
      display: flex;
      align-items: center;
      gap: var(--ui-space-4);
      height: var(--ui-navbar-height);
      padding: 0 var(--ui-space-4);
      background: var(--ui-color-surface);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius);
      font-family: var(--ui-font-default);
      line-height: 1.35;
      color: var(--ui-color-text);
      transition:
        background-color var(--ui-motion-base) var(--ui-ease-standard),
        border-color var(--ui-motion-base) var(--ui-ease-standard),
        color var(--ui-motion-base) var(--ui-ease-standard);
    }
    .ui-navbar.no-radius {
      border-radius: 0;
    }
    .ui-navbar.glass {
      background: var(--ui-glass-bg);
      backdrop-filter: blur(var(--ui-glass-blur));
      border-color: var(--ui-glass-border);
      box-shadow: var(--ui-glass-highlight);
    }
    :host(.ui-navbar-sticky) {
      position: sticky;
      top: 0;
      z-index: var(--ui-z-docked);
    }

    /* Overlay: the bar takes no room, so what follows (the hero) starts under it. */
    :host(.ui-navbar-overlay) {
      position: relative;
      z-index: var(--ui-z-docked);
      margin-block-end: calc(-1 * var(--ui-navbar-height));
    }
    :host(.ui-navbar-overlay.ui-navbar-sticky) {
      position: sticky;
    }
    .ui-navbar.solid {
      border-inline: 0;
      border-block-start: 0;
      box-shadow: 0 1px 0 var(--ui-color-border);
    }
    /* Over the photo: no fill, white text and controls. Every projected link, button and icon reads
       these tokens, so they turn white with the bar. */
    .ui-navbar.transparent {
      background: transparent;
      border-color: transparent;
      box-shadow: none;
      --ui-color-text: var(--ui-color-text-inverse);
      --ui-color-text-secondary: var(--ui-color-text-inverse);
      --ui-color-text-muted: var(--ui-color-text-inverse);
      --ui-color-primary: var(--ui-color-text-inverse);
      --ui-color-primary-hover: color-mix(in srgb, var(--ui-color-text-inverse) 88%, transparent);
      --ui-color-primary-active: color-mix(in srgb, var(--ui-color-text-inverse) 78%, transparent);
      --ui-color-primary-contrast: var(--navbar-brand);
      --ui-color-border: color-mix(in srgb, var(--ui-color-text-inverse) 35%, transparent);
      --ui-color-border-strong: color-mix(in srgb, var(--ui-color-text-inverse) 35%, transparent);
      --ui-color-surface-hover: color-mix(in srgb, var(--ui-color-text-inverse) 16%, transparent);
      --ui-color-border-focus: var(--ui-color-text-inverse);
    }

    .brand {
      font-weight: 700;
      color: var(--ui-color-text);
      letter-spacing: var(--ui-tracking-tight);
      display: flex;
      align-items: center;
      gap: var(--ui-space-2);
    }
    /* --ui-navbar-links-gap: the space between links (a theme or page sets it, e.g. 24px for an airy header). */
    .links {
      display: flex;
      align-items: center;
      gap: var(--ui-navbar-links-gap, var(--ui-space-2));
      flex: 1;
      min-width: 0;
    }
    /* linksAlign="end": the links sit beside the actions, away from the brand. */
    .links.end {
      justify-content: safe flex-end;
    }
    /* linksAlign="center": the links centred in the room between the brand and the actions (a site header). */
    .links.center {
      justify-content: safe center;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: var(--ui-space-2);
    }
    /* With the links in the menu, the actions still sit at the far end of the bar, not next to the brand. */
    .has-menu .actions {
      margin-inline-start: auto;
    }
    /* A projected wrapper would otherwise be one flex child and swallow the gap — see modal's .ft. */
    .actions ::ng-deep > div[navbar-actions],
    .actions ::ng-deep > span[navbar-actions] {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--ui-space-2);
    }

    .upper .links {
      text-transform: uppercase;
      letter-spacing: var(--ui-nav-letter-spacing);
      font-size: var(--ui-nav-font-size);
      font-weight: 600;
    }
    .upper .links:lang(dv) {
      text-transform: none;
      letter-spacing: 0;
    }
    /* Header links are words in a row, not links in running text: no underline until hovered, in every
       case (some underlined and some not, by how ui-link styles external links, read as broken). Beats a
       projected ui-link's own underline. With navCase="upper" the current page's link stays underlined. */
    .links ::ng-deep a {
      text-decoration: none;
    }
    .links ::ng-deep a:hover {
      text-decoration: underline;
      text-underline-offset: 6px;
      text-decoration-thickness: 1px;
    }
    .upper .links ::ng-deep [aria-current='page'] {
      text-decoration: underline;
      text-underline-offset: 6px;
      text-decoration-thickness: 1.5px;
    }

    /* Page width: the bar runs edge to edge, its content on the page column (--ui-page-max-width with
       --ui-page-gutter), lined up with the official banner and page sections above and below it. */
    .ui-navbar.page {
      padding-inline: max(var(--ui-page-gutter), calc((100% - var(--ui-page-max-width)) / 2));
      border-inline: 0;
      border-block-start: 0;
      border-radius: 0;
    }

    .menu-btn {
      display: none;
      place-items: center;
      inline-size: var(--ui-size-touch);
      block-size: var(--ui-size-touch);
      padding: 0;
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-button-radius);
      background: transparent;
      color: var(--ui-color-text);
      cursor: pointer;
    }
    .menu-btn:hover {
      background: var(--ui-color-surface-hover);
    }
    .menu-btn:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
    }
    .drawer-body {
      display: flex;
      flex-direction: column;
      gap: var(--ui-space-2);
    }

    @media (max-width: 63.99rem) {
      .has-menu:not(.fit) .links {
        display: none;
      }
      .has-menu:not(.fit) .menu-btn {
        display: inline-grid;
      }
    }
    /* menuWhen="overflow": links never wrap; when they do not all fit the bar becomes the menu bar. The links
       stay laid out (hidden, out of the flow and out of reach) so their width can still be measured. */
    .fit .links {
      white-space: nowrap;
    }
    .fit .links ::ng-deep > * {
      flex-shrink: 0;
    }
    .fit.collapsed .links {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 0;
      inline-size: 1px;
      overflow: hidden;
      visibility: hidden;
      pointer-events: none;
    }
    .fit.collapsed .menu-btn {
      display: inline-grid;
    }

    /*
     * On a narrow screen a single fixed-height row silently truncates: the last links and the whole
     * actions slot end up past the right edge, unreachable, with no scrollbar to hint at it. Wrapping
     * to a second row keeps everything on the page. The links row scrolls on its own as a last
     * resort, for a nav with more items than a phone can hold. A bar with a menu keeps one row: its
     * links are in the drawer.
     */
    @media (max-width: 48rem) {
      .ui-navbar:not(.has-menu) {
        height: auto;
        flex-wrap: wrap;
        padding-block: var(--ui-space-2);
        gap: var(--ui-space-2);
      }
      .ui-navbar:not(.has-menu) .brand {
        flex: 1 0 auto;
      }
      /* nowrap so a two-word link scrolls out of view rather than stacking into a tall column and
         dragging the whole bar down with it. */
      /* Padding/negative-margin pair: room for focus rings the scroller would otherwise clip, at no extra height.
         The row also starts a ghost button's padding (space-3) further left, so the first link's
         label lines up with the brand above it rather than sitting 12px in. */
      .ui-navbar:not(.has-menu) .links {
        order: 1;
        flex-basis: 100%;
        overflow-x: auto;
        scrollbar-width: none;
        white-space: nowrap;
        padding: var(--ui-space-1);
        margin: calc(var(--ui-space-1) * -1);
        margin-inline-start: calc((var(--ui-space-1) + var(--ui-space-3)) * -1);
      }
      .links::-webkit-scrollbar {
        display: none;
      }
      .actions {
        flex: 0 0 auto;
      }
      .has-menu .brand {
        flex: 1 1 auto;
        min-width: 0;
      }
    }

    /* Transparency is a preference: a solid bar for those who ask for less, and in forced colours. */
    @media (prefers-reduced-transparency: reduce) {
      .ui-navbar.transparent {
        background: var(--ui-color-surface);
        --ui-color-text: inherit;
      }
    }
    @media (forced-colors: active) {
      .ui-navbar.transparent {
        background: Canvas;
        color: CanvasText;
        border-color: CanvasText;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .ui-navbar {
        transition: none;
      }
    }
  `,
})
export class UiNavbar {
  private config = inject(UI_CONFIG);
  protected readonly strings = injectUiStrings();
  protected readonly menuIcon = Menu01Icon;
  sticky = input(false);
  /** The theme's brand stripe (`--ui-brand-stripe`) along the top edge, a site header's signature. */
  stripe = input(false);
  /** Accessible name for the <nav>. Set it when the page has more than one navigation landmark. */
  label = input<string>();
  glass = input<boolean>(this.config.glass);
  radius = input<boolean>(this.config.radius);
  /** Lie over the hero, transparent with white text, until the page scrolls or the menu opens. */
  overlay = input(false);
  /** How far (px) the page scrolls before an overlay bar turns solid. */
  overlayThreshold = input(24);
  /** `upper`: small upper-case links with the theme's navigation tracking and size. */
  navCase = input<'none' | 'upper'>('none');
  /** `page`: edge to edge, with the content on the page column (`--ui-page-max-width`), like a site header. */
  width = input<'full' | 'page'>('full');
  /** A menu button and drawer below 64rem, holding the `[navbar-drawer]` content. */
  menu = input(false);
  /** With `menu`: `drawer` (default) slides in from the end side; `fullscreen` covers the whole screen. */
  menuLayout = input<'drawer' | 'fullscreen'>('drawer');
  /** The menu button's name and the drawer's title (default: the library's "Menu"). */
  menuLabel = input<string>();
  /**
   * `start` (default): the links follow the brand. `end`: they sit at the far side, next to the actions (mirrored in
   * RTL). `center`: centred in the room between the brand and the actions.
   */
  linksAlign = input<'start' | 'end' | 'center'>('start');
  /** With `menu`: `narrow` switches to the menu under 64rem; `overflow` switches when the links stop fitting. */
  menuWhen = input<'narrow' | 'overflow'>('narrow');
  /** Whether the menu drawer is open. */
  menuOpen = model(false);

  private readonly scrolled = signal(false);
  /** menuWhen="overflow": the brand, links and actions do not fit on one line. */
  protected readonly overflowing = signal(false);
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');
  private readonly linksBox = viewChild.required<ElementRef<HTMLElement>>('links');
  /** Transparent only over the hero: an overlay bar, not scrolled, menu closed. */
  protected readonly transparent = computed(
    () => this.overlay() && !this.scrolled() && !this.menuOpen(),
  );

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const bar = this.bar().nativeElement;
      const links = this.linksBox().nativeElement;
      observeFit(
        () => [bar, ...Array.from(bar.querySelectorAll('.brand, .actions'))],
        links,
        () => this.measure(),
        destroyRef,
      );
    });
    const view = inject(DOCUMENT).defaultView;
    if (!view) return;
    const update = () => this.scrolled.set(view.scrollY > this.overlayThreshold());
    update();
    view.addEventListener('scroll', update, { passive: true });
    inject(DestroyRef).onDestroy(() => view.removeEventListener('scroll', update));
  }

  /** Whether brand + links (their own widths, never wrapped) + actions (without the menu button) fit the bar. */
  private measure(): void {
    if (!this.menu() || this.menuWhen() !== 'overflow') return;
    const bar = this.bar().nativeElement;
    const links = this.linksBox().nativeElement;
    const style = getComputedStyle(bar);
    const gap = parseFloat(style.columnGap) || 0;
    const width = (element: Element | null) => element?.getBoundingClientRect().width ?? 0;
    const items = Array.from(links.children);
    const linksWidth =
      items.reduce((sum, item) => sum + width(item), 0) +
      Math.max(items.length - 1, 0) * (parseFloat(getComputedStyle(links).columnGap) || 0);
    const actions = bar.querySelector('.actions');
    const menuButton = actions?.querySelector('.menu-btn') ?? null;
    const menuShown = !!menuButton && getComputedStyle(menuButton).display !== 'none';
    const actionsWidth =
      width(actions) -
      (menuShown ? width(menuButton) + (parseFloat(getComputedStyle(actions!).columnGap) || 0) : 0);
    const needed =
      (parseFloat(style.paddingInlineStart) || 0) +
      (parseFloat(style.paddingInlineEnd) || 0) +
      width(bar.querySelector('.brand')) +
      gap +
      linksWidth +
      gap +
      actionsWidth;
    this.overflowing.set(needed > bar.clientWidth + 0.5);
  }

  /** A followed link in the drawer closes it, so the new page is not hidden behind it. */
  protected closeOnLink(event: Event): void {
    if ((event.target as Element | null)?.closest('a[href]')) this.menuOpen.set(false);
  }
}
