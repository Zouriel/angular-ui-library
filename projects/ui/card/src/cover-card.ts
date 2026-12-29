import { Component, Directive, booleanAttribute, computed, input, linkedSignal, output } from '@angular/core';
import { injectUiLinkNavigator, injectUiStrings, uiFollowLink, uiFormatString, uiPosterFallback } from '@zouriel/ui';
import { UiAvatar, UiBadge, type UiBadgeTone } from '@zouriel/ui/badge';
import { UiSkeleton } from '@zouriel/ui/skeleton';

/**
 * `ui-cover-card` (0.149.0): an upright cover with words under it, for a catalogue of stories or art.
 * The cover and the title are one link (or, without `href`, one button that emits `activate`); the creator
 * is a second link of its own. A `[cover-action]` element (a like or menu button) sits over the cover's top
 * end, beside the link and never inside it, so pressing it never opens the card. Without a picture, or when
 * it fails to load, the cover is a gradient of `colors`. With an `href`, a plain click on an app-internal
 * link goes to the app's link navigator (`provideUiRouterLinks()`), as on `ui-card`. The title clamps to two
 * lines. Lay several out with `ui-cover-grid` or `ui-shelf`.
 */
@Component({
  selector: 'ui-cover-card',
  imports: [UiAvatar, UiBadge, UiSkeleton],
  host: { '[style.--_ratio]': 'ratio()', '[attr.aria-busy]': 'loading() || null' },
  template: `
    @if (loading()) {
      <span class="cover"><ui-skeleton width="100%" height="100%" /></span>
      <ui-skeleton shape="text" width="85%" />
      <ui-skeleton shape="text" width="55%" />
    } @else {
      <div class="card">
        @if (href() !== null) {
          <a class="main" [attr.href]="href()" [attr.target]="target()" [attr.rel]="target() === '_blank' ? 'noopener noreferrer' : null" (click)="follow($event, href())">
            <span class="cover" [style.background]="picture() ? null : fallback()">
              @if (badge()) { <ui-badge class="flag" [tone]="badgeTone()">{{ badge() }}</ui-badge> }
              @if (picture(); as p) { <img [src]="p" [alt]="alt()" loading="lazy" decoding="async" (error)="failed.set(true)" /> }
              @else if (alt()) { <span class="sr" role="img" [attr.aria-label]="alt()"></span> }
              @if (value() !== null) {
                <span class="track" aria-hidden="true"><span class="fill" [style.width.%]="value()"></span></span>
                <span class="sr">{{ progressLabel() }}</span>
              }
            </span>
            <span class="title" dir="auto">{{ title() }}</span>
          </a>
        } @else {
          <button type="button" class="main" (click)="activate.emit()">
            <span class="cover" [style.background]="picture() ? null : fallback()">
              @if (badge()) { <ui-badge class="flag" [tone]="badgeTone()">{{ badge() }}</ui-badge> }
              @if (picture(); as p) { <img [src]="p" [alt]="alt()" loading="lazy" decoding="async" (error)="failed.set(true)" /> }
              @else if (alt()) { <span class="sr" role="img" [attr.aria-label]="alt()"></span> }
              @if (value() !== null) {
                <span class="track" aria-hidden="true"><span class="fill" [style.width.%]="value()"></span></span>
                <span class="sr">{{ progressLabel() }}</span>
              }
            </span>
            <span class="title" dir="auto">{{ title() }}</span>
          </button>
        }
        <div class="action"><ng-content select="[cover-action]" /></div>
      </div>
      @if (creator(); as name) {
        @if (creatorHref() !== null) {
          <a class="creator" [attr.href]="creatorHref()" (click)="follow($event, creatorHref())">
            @if (creatorAvatar()) { <ui-avatar size="sm" alt="" [src]="creatorAvatar()!" [name]="name" aria-hidden="true" /> }
            <span class="name" dir="auto">{{ name }}</span>
          </a>
        } @else {
          <span class="creator">
            @if (creatorAvatar()) { <ui-avatar size="sm" alt="" [src]="creatorAvatar()!" [name]="name" aria-hidden="true" /> }
            <span class="name" dir="auto">{{ name }}</span>
          </span>
        }
      }
      @if (meta().length) { <span class="meta" dir="auto">{{ meta().join(' · ') }}</span> }
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: stretch; gap: var(--ui-space-1); min-width: 0;
      font-family: var(--ui-font-default); color: var(--ui-color-text); line-height: 1.35; }
    .card { position: relative; min-width: 0; }
    .main { display: flex; flex-direction: column; gap: var(--ui-space-2); width: 100%; min-width: 0; padding: 0; border: 0; background: transparent;
      color: inherit; font: inherit; text-align: start; text-decoration: none; cursor: pointer; border-radius: var(--ui-radius-lg); }
    .main:focus-visible { outline: none; }
    .cover { position: relative; display: block; width: 100%; aspect-ratio: var(--_ratio, 0.6667); overflow: hidden; isolation: isolate;
      border-radius: var(--ui-radius-lg); background: var(--ui-color-surface-raised); box-shadow: var(--ui-shadow-1);
      transition: transform var(--ui-motion-base) var(--ui-ease-standard), box-shadow var(--ui-motion-base) var(--ui-ease-standard); }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
    .main:hover .cover { transform: translateY(-3px); box-shadow: var(--ui-shadow-2); }
    .main:focus-visible .cover { box-shadow: var(--ui-focus-ring); }
    @media (prefers-reduced-motion: reduce) { .cover { transition: none; } .main:hover .cover { transform: none; } }
    .flag { position: absolute; top: var(--ui-space-2); inset-inline-start: var(--ui-space-2); z-index: 1; max-width: calc(100% - 2 * var(--ui-space-2) - var(--ui-size-touch)); }
    .track { position: absolute; inset-inline: 0; bottom: 0; z-index: 1; height: 5px; background: color-mix(in srgb, var(--ui-media-scrim) 55%, transparent); }
    .fill { display: block; height: 100%; background: var(--ui-color-accent); }
    .title { font-weight: 600; font-size: var(--ui-font-size-md); overflow-wrap: anywhere; overflow: hidden;
      display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .action { position: absolute; top: var(--ui-space-2); inset-inline-end: var(--ui-space-2); z-index: 2; display: flex; gap: var(--ui-space-1); }
    .action:empty { display: none; }
    /* A round surface under the action, so any icon button reads on any picture. */
    .action ::ng-deep > * { border-radius: var(--ui-radius-pill); background: var(--ui-color-surface); box-shadow: var(--ui-shadow-1); }
    .creator { display: inline-flex; align-items: center; gap: var(--ui-space-2); align-self: flex-start; max-width: 100%; min-width: 0;
      font-size: var(--ui-font-size-sm); color: var(--ui-color-text-secondary); text-decoration: none; border-radius: var(--ui-radius-xs); }
    a.creator:hover .name { text-decoration: underline; color: var(--ui-color-text); }
    a.creator:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    a.creator { min-height: 24px; }
    /* A 44px target without 44px of air around the line. */
    @media (pointer: coarse) { a.creator { min-height: var(--ui-size-touch); margin-block: calc(-1 * var(--ui-space-2)); position: relative; } }
    .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .meta { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); overflow-wrap: anywhere; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  `,
})
export class UiCoverCard {
  readonly src = input<string | null>(null);
  readonly alt = input('');
  readonly title = input.required<string>();
  readonly href = input<string | null>(null);
  readonly target = input<string | null>(null);
  /** Width / height of the cover. */
  readonly ratio = input(2 / 3);
  readonly creator = input<string | null>(null);
  readonly creatorHref = input<string | null>(null);
  readonly creatorAvatar = input<string | null>(null);
  /** Short facts under the creator, joined by a dot: ["12 chapters", "3.4K reads"]. */
  readonly meta = input<string[]>([]);
  /** A short word over the cover's top start. */
  readonly badge = input<string | null>(null);
  readonly badgeTone = input<UiBadgeTone>('media');
  /** 0-100: a thin bar at the cover's bottom. Null: none. */
  readonly progress = input<number | null>(null);
  /** Gradient stops for a cover without a picture. Without them the theme's primary and accent. */
  readonly colors = input<string[] | null>(null);
  readonly loading = input(false, { transform: booleanAttribute });
  /** The cover was pressed; only without `href`. */
  readonly activate = output<void>();

  private readonly navigator = injectUiLinkNavigator();
  private readonly strings = injectUiStrings();
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  protected readonly picture = computed(() => (this.failed() ? null : this.src()));
  protected readonly fallback = computed(() => uiPosterFallback(this.colors()));
  protected readonly value = computed(() => {
    const p = this.progress();
    return p === null || Number.isNaN(p) ? null : Math.max(0, Math.min(100, p));
  });
  protected readonly progressLabel = computed(() => uiFormatString(this.strings.coverProgress, { n: Math.round(this.value() ?? 0) }));

  protected follow(e: MouseEvent, href: string | null): void {
    uiFollowLink(this.navigator, href, e, this.target());
  }
}

/**
 * `ui-cover-grid` (0.149.0): a responsive grid for `ui-cover-card`s: as many columns of at least `min`
 * pixels as fit, and never fewer than two, so a phone (320-390px) shows two.
 */
@Directive({
  selector: 'ui-cover-grid',
  host: {
    '[style.display]': "'grid'",
    '[style.grid-template-columns]': 'columns()',
    '[style.gap]': "'var(--ui-space-' + gap() + ')'",
    '[style.align-items]': "'start'",
    '[style.min-width.px]': '0',
  },
})
export class UiCoverGrid {
  /** The least width of a column, in pixels. */
  readonly min = input(160);
  /** The space between covers, a `--ui-space-*` step (as `ui-grid`). */
  readonly gap = input<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12>(4);
  protected readonly columns = computed(
    () => `repeat(auto-fill, minmax(min(${this.min()}px, calc((100% - var(--ui-space-${this.gap()})) / 2)), 1fr))`,
  );
}
