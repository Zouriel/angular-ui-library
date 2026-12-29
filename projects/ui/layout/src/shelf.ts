import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowLeft01Icon from '@hugeicons/core-free-icons/ArrowLeft01Icon';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import { injectUiLinkNavigator, injectUiStrings, uiFollowLink } from '@zouriel/ui';
import { UiIconButton } from '@zouriel/ui/button';

let shelfIds = 0;

/**
 * `ui-shelf` (0.149.0): a titled row that scrolls sideways. Give it `heading`, an optional `description`
 * and "See all" link (`href` + `linkLabel`), and project the items, each its own element, `itemWidth`
 * pixels wide. Touch scrolls natively and items snap; devices with a fine pointer get previous / next
 * buttons, shown only when there is somewhere to go. The host never widens the page.
 */
@Component({
  selector: 'ui-shelf',
  imports: [HugeiconsIconComponent, UiIconButton],
  host: { '[style.--_item]': "itemWidth() + 'px'" },
  template: `
    <section [attr.aria-label]="label()" [attr.aria-labelledby]="label() ? null : headingId">
      <header>
        <div class="words">
          <h2 [id]="headingId">{{ heading() }}</h2>
          @if (description()) { <p>{{ description() }}</p> }
        </div>
        @if (href() !== null) {
          <a class="all" [attr.href]="href()" (click)="follow($event)">{{ linkLabel() ?? strings.shelfSeeAll }}</a>
        }
      </header>
      <div class="viewport">
        <div #track class="track" tabindex="-1" (scroll)="measure()"><ng-content /></div>
        @if (canBack()) {
          <ui-icon-button class="nav back" variant="secondary" size="lg" [round]="true" [label]="strings.shelfBack" (click)="page(-1)">
            <hugeicons-icon [icon]="backIcon" [size]="18" [strokeWidth]="2" />
          </ui-icon-button>
        }
        @if (canForward()) {
          <ui-icon-button class="nav forward" variant="secondary" size="lg" [round]="true" [label]="strings.shelfForward" (click)="page(1)">
            <hugeicons-icon [icon]="forwardIcon" [size]="18" [strokeWidth]="2" />
          </ui-icon-button>
        }
      </div>
    </section>
  `,
  styles: `
    :host { display: block; min-width: 0; max-width: 100%; font-family: var(--ui-font-default); color: var(--ui-color-text); }
    header { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--ui-space-3); margin-bottom: var(--ui-space-2); }
    .words { min-width: 0; }
    h2 { margin: 0; font-family: var(--ui-font-display); font-size: var(--ui-font-size-h3); font-weight: var(--ui-font-weight-heading, 600);
      line-height: var(--ui-line-height-heading, 1.25); letter-spacing: var(--ui-tracking-tight); color: var(--ui-heading-color, currentColor); overflow-wrap: anywhere; }
    p { margin: var(--ui-space-1) 0 0; font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .all { flex: none; display: inline-flex; align-items: center; min-height: 24px; font-size: var(--ui-font-size-sm); font-weight: 600; color: var(--ui-link-color);
      text-decoration: none; border-radius: var(--ui-radius-xs); }
    .all:hover { text-decoration: underline; color: var(--ui-link-color-hover); }
    .all:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    @media (pointer: coarse) { .all { min-height: var(--ui-size-touch); min-width: var(--ui-size-touch); justify-content: flex-end; } }
    .viewport { position: relative; min-width: 0; }
    /* The padding keeps a lifted item and its focus ring inside the scroller; the margin takes it back. */
    .track { display: flex; gap: var(--ui-space-3); overflow-x: auto; overflow-y: hidden; scroll-snap-type: x proximity; overscroll-behavior-x: contain;
      padding: 6px; margin: 0 -6px; scroll-padding-inline: 6px; scrollbar-width: none; }
    .track::-webkit-scrollbar { display: none; }
    .track ::ng-deep > * { flex: 0 0 var(--_item); width: var(--_item); min-width: 0; scroll-snap-align: start; }
    .nav { display: none; position: absolute; top: 40%; z-index: 3; border-radius: var(--ui-radius-pill); box-shadow: var(--ui-shadow-2); transform: translateY(-50%); }
    .back { inset-inline-start: var(--ui-space-1); }
    .forward { inset-inline-end: var(--ui-space-1); }
    :host:dir(rtl) .nav hugeicons-icon { transform: scaleX(-1); }
    @media (hover: hover) and (pointer: fine) { .nav { display: inline-flex; } }
  `,
})
export class UiShelf {
  readonly heading = input.required<string>();
  readonly description = input<string | null>(null);
  /** With `linkLabel`, a link at the heading's end; without one it reads "See all". */
  readonly href = input<string | null>(null);
  readonly linkLabel = input<string | null>(null);
  /** Each item's width in pixels. */
  readonly itemWidth = input(168);
  /** The region's name for screen readers; default the heading. */
  readonly label = input<string | null>(null);

  protected readonly strings = injectUiStrings();
  protected readonly backIcon = ArrowLeft01Icon;
  protected readonly forwardIcon = ArrowRight01Icon;
  protected readonly headingId = `ui-shelf-${++shelfIds}`;
  private readonly navigator = injectUiLinkNavigator();
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  private readonly back = signal(false);
  private readonly forward = signal(false);
  protected readonly canBack = computed(() => this.back());
  protected readonly canForward = computed(() => this.forward());

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.track().nativeElement;
      this.measure();
      const cleanups: (() => void)[] = [];
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => this.measure());
        const watch = () => { ro.observe(el); for (const c of Array.from(el.children)) ro.observe(c); };
        watch();
        cleanups.push(() => ro.disconnect());
        if (typeof MutationObserver !== 'undefined') {
          const mo = new MutationObserver(() => { watch(); this.measure(); });
          mo.observe(el, { childList: true });
          cleanups.push(() => mo.disconnect());
        }
      }
      destroy.onDestroy(() => cleanups.forEach((c) => c()));
    });
  }

  /** Re-reads where the row is, so the arrows show only where there is somewhere to go. */
  protected measure(): void {
    const el = this.track().nativeElement;
    // In RTL scrollLeft runs from 0 to -(overflow); its size is the distance from the start either way.
    const at = Math.abs(el.scrollLeft);
    const most = el.scrollWidth - el.clientWidth;
    const focused = this.host.contains(el.ownerDocument.activeElement) && !!el.ownerDocument.activeElement?.closest('.nav');
    const back = at > 1;
    const forward = at < most - 1;
    const lost = focused && ((this.back() && !back && !!el.ownerDocument.activeElement?.closest('.back')) || (this.forward() && !forward && !!el.ownerDocument.activeElement?.closest('.forward')));
    this.back.set(back);
    this.forward.set(forward);
    // The arrow that had focus is about to go: keep the keyboard in the row, not on <body>.
    if (lost) el.focus({ preventScroll: true });
  }

  protected page(direction: 1 | -1): void {
    const el = this.track().nativeElement;
    const rtl = getComputedStyle(el).direction === 'rtl';
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * (rtl ? -1 : 1) * Math.max(this.itemWidth(), el.clientWidth * 0.8), behavior: reduce ? 'auto' : 'smooth' });
  }

  protected follow(e: MouseEvent): void {
    uiFollowLink(this.navigator, this.href(), e);
  }
}
