import { Component, input } from '@angular/core';
import { HugeiconsIconComponent, type IconSvgObject } from '@hugeicons/angular';
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon';
import { injectUiLinkNavigator, uiFollowLink } from '@zouriel/ui';
import { UiScrollFade } from '@zouriel/ui/behaviors';

/**
 * `ui-pill-link` — one quick link of a `ui-pill-links` row: a small rounded pill with an optional icon. `emphasis`
 * makes it the row's way onward ("Browse all services"): a filled pill with an arrow that points the reading way.
 * The pill is a real link (`href`), handed to the app's link navigator like the library's other links.
 */
@Component({
  selector: 'ui-pill-link',
  imports: [HugeiconsIconComponent],
  host: {
    role: 'listitem',
    '[attr.data-emphasis]': 'emphasis() || null',
    '[attr.data-current]': 'current() || null',
  },
  template: `
    <a
      class="pill"
      [attr.href]="href()"
      [attr.target]="target()"
      [attr.aria-current]="current() ? 'page' : null"
      (click)="follow($event)"
    >
      @if (icon(); as i) {
        <hugeicons-icon
          class="icon"
          [icon]="i"
          [size]="16"
          [strokeWidth]="1.8"
          aria-hidden="true"
        />
      }
      <span class="text">{{ label() }}</span>
      @if (emphasis()) {
        <hugeicons-icon
          class="icon arrow"
          [icon]="arrowIcon"
          [size]="16"
          [strokeWidth]="1.8"
          aria-hidden="true"
        />
      }
    </a>
  `,
  styles: `
    :host {
      display: block;
      flex: none;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: var(--ui-space-2);
      box-sizing: border-box;
      min-height: var(--ui-size-sm);
      padding: var(--ui-space-1) var(--ui-space-4);
      border-radius: var(--ui-radius-pill);
      font-family: var(--ui-font-default);
      font-size: var(--ui-font-size-sm);
      font-weight: 500;
      line-height: 1.3;
      white-space: nowrap;
      text-decoration: none;
      color: var(--ui-pill-link-color);
      background: var(--ui-pill-link-bg);
      border: 1px solid var(--ui-pill-link-border);
    }
    .pill:hover {
      background: var(--ui-pill-link-bg-hover);
      border-color: var(--ui-pill-link-border-hover);
    }
    .pill:focus-visible {
      outline: 2px solid var(--ui-pill-link-color);
      outline-offset: 2px;
    }
    .icon {
      display: block;
      flex: none;
    }
    .arrow:dir(rtl),
    :host-context([dir='rtl']) .arrow {
      transform: scaleX(-1);
    }
    :host([data-emphasis]) .pill {
      font-weight: 600;
      color: var(--ui-pill-link-strong-color);
      background: var(--ui-pill-link-strong-bg);
      border-color: var(--ui-pill-link-strong-bg);
    }
    :host([data-current]) .pill {
      font-weight: 600;
      color: var(--ui-pill-link-current-color);
      background: var(--ui-pill-link-current-bg);
      border-color: var(--ui-pill-link-current-bg);
    }
    :host([data-emphasis]) .pill:hover {
      background: var(--ui-pill-link-strong-bg-hover);
      border-color: var(--ui-pill-link-strong-bg-hover);
    }
    @media (prefers-reduced-motion: no-preference) {
      .pill {
        transition:
          background var(--ui-motion-fast) var(--ui-ease-standard),
          border-color var(--ui-motion-fast) var(--ui-ease-standard);
      }
    }
    @media (forced-colors: active) {
      .pill {
        border-color: LinkText;
      }
    }
  `,
})
export class UiPillLink {
  private readonly navigator = injectUiLinkNavigator();
  protected readonly arrowIcon = ArrowRight02Icon;
  readonly href = input.required<string>();
  readonly label = input.required<string>();
  readonly icon = input<IconSvgObject | null>(null);
  /** The row's way onward ("See everything"): filled, with an arrow. */
  readonly emphasis = input(false);
  /** The page being shown (its section): marked as the current page, a tinted pill in `tabs`. */
  readonly current = input(false);
  readonly target = input<string | null>(null);

  protected follow(event: MouseEvent): void {
    uiFollowLink(this.navigator, this.href(), event, this.target());
  }
}

/**
 * `ui-pill-links` — a short row of quick links as pills under a heading word ("Popular"), e.g. the most used tasks
 * inside a photo hero under its search. Wraps from 600px; on phones one row that swipes sideways, running to the
 * screen edges (`--ui-page-gutter`), fading at an edge with more pills past it.
 *
 * `appearance="media"` (default) is for a photo under a scrim: see-through white pills with white text, the
 * emphasised one solid white with primary text. `appearance="surface"` is for the page: outlined pills in the
 * page's colours, the emphasised one primary. `appearance="tabs"` is a section's own menu (a portal bar): plain words
 * without outlines, the `current` pill tinted (accent tint, link colour).
 *
 *   <ui-pill-links label="Popular">
 *     <ui-pill-link href="/report" [icon]="flagIcon" label="Report a problem" />
 *     <ui-pill-link href="/services" label="All services" [emphasis]="true" />
 *   </ui-pill-links>
 */
@Component({
  selector: 'ui-pill-links',
  imports: [UiScrollFade],
  host: { '[attr.data-appearance]': 'appearance()' },
  template: `
    <nav
      class="row"
      [attr.aria-labelledby]="label() ? id + '-l' : null"
      [attr.aria-label]="label() ? null : ariaLabel()"
    >
      @if (label()) {
        <span class="label" [id]="id + '-l'">{{ label() }}</span>
      }
      <div class="pills" role="list" uiScrollFade [uiScrollFadeSize]="40"><ng-content /></div>
    </nav>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
      --ui-pill-link-current-color: var(--ui-link-color);
      --ui-pill-link-current-bg: var(--ui-color-accent-subtle);
      --ui-pill-link-color: var(--ui-media-on-scrim);
      --ui-pill-link-bg: color-mix(in srgb, var(--ui-media-on-scrim) 14%, transparent);
      --ui-pill-link-border: color-mix(in srgb, var(--ui-media-on-scrim) 40%, transparent);
      --ui-pill-link-bg-hover: color-mix(in srgb, var(--ui-media-on-scrim) 26%, transparent);
      --ui-pill-link-border-hover: color-mix(in srgb, var(--ui-media-on-scrim) 65%, transparent);
      --ui-pill-link-strong-color: var(--ui-color-primary);
      --ui-pill-link-strong-bg: var(--ui-media-on-scrim);
      --ui-pill-link-strong-bg-hover: color-mix(
        in srgb,
        var(--ui-color-primary) 10%,
        var(--ui-media-on-scrim)
      );
    }
    :host([data-appearance='surface']) {
      --ui-pill-link-color: var(--ui-color-text);
      --ui-pill-link-bg: var(--ui-color-surface);
      --ui-pill-link-border: var(--ui-color-border);
      --ui-pill-link-bg-hover: var(--ui-color-surface-hover);
      --ui-pill-link-border-hover: var(--ui-color-primary);
      --ui-pill-link-strong-color: var(--ui-color-primary-contrast);
      --ui-pill-link-strong-bg: var(--ui-color-primary);
      --ui-pill-link-strong-bg-hover: var(--ui-color-primary-hover);
    }
    /* A section's own menu (a portal bar): plain words, the current page a tinted pill in the link colour. */
    :host([data-appearance='tabs']) {
      --ui-pill-link-color: var(--ui-color-text);
      --ui-pill-link-bg: transparent;
      --ui-pill-link-border: transparent;
      --ui-pill-link-bg-hover: var(--ui-color-surface-hover);
      --ui-pill-link-border-hover: transparent;
      --ui-pill-link-strong-color: var(--ui-color-primary-contrast);
      --ui-pill-link-strong-bg: var(--ui-color-primary);
      --ui-pill-link-strong-bg-hover: var(--ui-color-primary-hover);
    }
    :host([data-appearance='tabs']) .pills {
      gap: var(--ui-space-1);
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ui-space-2) var(--ui-space-3);
      font-family: var(--ui-font-default);
    }
    .label {
      inline-size: 100%;
      font-size: var(--ui-font-size-sm);
      font-weight: 600;
      color: var(--ui-pill-link-color);
      opacity: 0.85;
    }
    :host([data-appearance='surface']) .label {
      color: var(--ui-color-text-muted);
      opacity: 1;
    }
    .pills {
      display: flex;
      flex-wrap: nowrap;
      gap: var(--ui-space-2);
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
      inline-size: calc(100% + 2 * var(--ui-page-gutter));
      margin-inline: calc(-1 * var(--ui-page-gutter));
      padding: 2px var(--ui-page-gutter) var(--ui-space-1);
      box-sizing: border-box;
      scroll-snap-type: x proximity;
    }
    .pills::-webkit-scrollbar {
      display: none;
    }
    .pills ::slotted(*),
    .pills > * {
      scroll-snap-align: start;
    }
    @media (min-width: 600px) {
      .pills {
        flex-wrap: wrap;
        overflow: visible;
        inline-size: auto;
        margin-inline: 0;
        padding: 0;
      }
    }
  `,
})
export class UiPillLinks {
  protected readonly id = `ui-pill-links-${++seq}`;
  /** The word before the pills ("Popular"); also names the navigation landmark. */
  readonly label = input<string | null | undefined>(null);
  /** The landmark's name when there is no visible `label`. */
  readonly ariaLabel = input<string | null>(null);
  readonly appearance = input<'media' | 'surface' | 'tabs'>('media');
}

let seq = 0;
