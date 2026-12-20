import { Component, computed, input } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import { injectUiLinkNavigator, uiFollowLink } from '@zouriel/ui';

/**
 * `ui-nav-row` — one large link of a `ui-nav-rows` list: the label in a big weight and a chevron that points the
 * reading way. The page that is open (`current`, or the app's link navigator saying so) is marked
 * `aria-current="page"` and drawn in the primary colour.
 */
@Component({
  selector: 'ui-nav-row',
  imports: [HugeiconsIconComponent],
  host: { role: 'listitem' },
  template: `
    <a
      class="row"
      [attr.href]="href()"
      [attr.aria-current]="isCurrent() ? 'page' : null"
      (click)="follow($event)"
    >
      <span class="label">{{ label() }}</span>
      <hugeicons-icon
        class="chevron"
        [icon]="chevron"
        [size]="20"
        [strokeWidth]="1.8"
        aria-hidden="true"
      />
    </a>
  `,
  styles: `
    :host {
      display: block;
      border-block-end: 1px solid var(--ui-color-border);
    }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-3);
      min-height: var(--ui-size-touch);
      padding: var(--ui-space-4) var(--ui-space-1);
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-lg);
      font-weight: 600;
      line-height: 1.25;
      color: var(--ui-color-text);
      text-decoration: none;
    }
    .row:hover .label {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
    .row:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
      border-radius: var(--ui-radius-sm);
    }
    .row[aria-current='page'] {
      color: var(--ui-color-primary);
    }
    .chevron {
      display: block;
      flex: none;
      color: var(--ui-color-text-muted);
    }
    .row[aria-current='page'] .chevron {
      color: currentColor;
    }
    .chevron:dir(rtl),
    :host-context([dir='rtl']) .chevron {
      transform: scaleX(-1);
    }
  `,
})
export class UiNavRow {
  private readonly navigator = injectUiLinkNavigator();
  protected readonly chevron = ArrowRight01Icon;
  readonly href = input.required<string>();
  readonly label = input.required<string>();
  /** Marks the row as the page that is open; left unset, the app's link navigator decides. */
  readonly current = input<boolean | null>(null);
  protected readonly isCurrent = computed(
    () => this.current() ?? this.navigator?.isCurrent?.(this.href()) ?? false,
  );

  protected follow(event: MouseEvent): void {
    uiFollowLink(this.navigator, this.href(), event);
  }
}

/**
 * `ui-nav-rows` — a site's main sections as large rows with chevrons, divided by hairlines: the top of a phone
 * menu (`ui-navbar menuLayout="fullscreen"`), above smaller task tiles and links.
 *
 *   <ui-nav-rows label="Sections">
 *     <ui-nav-row href="/services" label="Services" />
 *     <ui-nav-row href="/news" label="News" />
 *   </ui-nav-rows>
 */
@Component({
  selector: 'ui-nav-rows',
  template: `<nav [attr.aria-label]="label() || null">
    <div class="rows" role="list"><ng-content /></div>
  </nav>`,
  styles: `
    :host {
      display: block;
    }
    .rows {
      display: flex;
      flex-direction: column;
    }
  `,
})
export class UiNavRows {
  /** The navigation landmark's name. */
  readonly label = input<string | null>(null);
}
