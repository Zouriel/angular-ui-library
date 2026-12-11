import { Component, input, inject } from '@angular/core';
import { HugeiconsIconComponent, type IconSvgObject } from '@hugeicons/angular';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import { injectUiLinkNavigator, uiFollowLink } from '@zouriel/ui';

export interface UiLinkRowMeta {
  label: string;
  icon?: IconSvgObject;
  /** A CSS colour (or var()) for an 8px dot before the label: the portal a service belongs to. */
  dot?: string;
  /** Isolate the label left-to-right (a fee). */
  ltr?: boolean;
}

/**
 * `ui-meta-line` — a line of small facts, each with an optional icon or coloured dot (the portal a service belongs
 * to, its sign-in level, its fee), wrapping on narrow screens. The same line `ui-link-row` shows under its summary;
 * on its own, e.g. under a service page's lead ("● ConnectAddu"). Icons and dots are decorative.
 *
 *   <ui-meta-line [items]="[{ label: 'ConnectAddu', dot: 'var(--portal)' }, { label: 'MVR 150', ltr: true }]" />
 */
@Component({
  selector: 'ui-meta-line',
  imports: [HugeiconsIconComponent],
  template: `@for (item of items(); track item.label) { <span class="item" [attr.dir]="item.ltr ? 'ltr' : null" [class.ltr]="item.ltr">
      @if (item.icon) { <hugeicons-icon [icon]="item.icon" [size]="16" [strokeWidth]="1.8" aria-hidden="true" /> } @else if (item.dot) { <span class="dot" [style.background-color]="item.dot" aria-hidden="true"></span> }{{ item.label }}
    </span> }`,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: var(--ui-space-1) var(--ui-space-4); color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); font-family: var(--ui-font-default); }
    .item { display: inline-flex; align-items: center; gap: var(--ui-space-1); }
    .ltr { unicode-bidi: isolate; }
    .dot { inline-size: 8px; block-size: 8px; border-radius: 50%; flex: none; }
  `,
})
export class UiMetaLine {
  readonly items = input<UiLinkRowMeta[]>([]);
}

/**
 * `ui-link-row` — one entry of a directory (a service): the whole row is one link with its title,
 * a summary and meta items (portal dot, sign-in level, fee), and a chevron that points the reading way.
 * Use inside `ui-link-rows`.
 */
@Component({
  selector: 'ui-link-row',
  imports: [HugeiconsIconComponent, UiMetaLine],
  host: { role: 'listitem' },
  template: `<a class="row" [href]="href()" [attr.target]="external() ? '_blank' : null" [attr.rel]="external() ? 'noopener noreferrer' : null" (click)="follow($event)">
    <span class="title">{{ title() }}</span>
    @if (summary()) { <span class="summary">{{ summary() }}</span> }
    @if (meta().length) { <ui-meta-line class="meta" [items]="meta()" /> }
    <hugeicons-icon class="chev" [icon]="chevron" [size]="20" [strokeWidth]="1.8" aria-hidden="true" />
  </a>`,
  styles: `
    :host { display: block; border-bottom: 1px solid var(--ui-color-border); }
    .row { display: grid; grid-template-columns: minmax(0, 1fr) auto; font-family: var(--ui-font-default); gap: var(--ui-space-1) var(--ui-space-4); padding: var(--ui-space-4) var(--ui-space-1); color: var(--ui-color-text); text-decoration: none; }
    .title { grid-column: 1; font-weight: 600; font-size: var(--ui-font-size-lg); line-height: 1.3; }
    .summary { grid-column: 1; color: var(--ui-color-text-secondary); }
    .meta { grid-column: 1; }
    .chev { grid-column: 2; grid-row: 1 / span 3; align-self: center; color: var(--ui-color-text-muted); }
    .row:hover .title { text-decoration: underline; text-underline-offset: 3px; }
    .row:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); border-radius: var(--ui-radius-xs); }
    :host-context([dir="rtl"]) .chev { transform: scaleX(-1); }
    @media (pointer: coarse) { .row { min-height: var(--ui-size-touch); } }
  `,
})
export class UiLinkRow {
  readonly title = input.required<string>();
  readonly summary = input('');
  readonly href = input.required<string>();
  readonly external = input(false);
  readonly meta = input<UiLinkRowMeta[]>([]);
  protected readonly chevron = ArrowRight01Icon;
  private readonly navigator = injectUiLinkNavigator();
  protected follow(event: MouseEvent): void {
    uiFollowLink(this.navigator, this.href(), event, this.external() ? '_blank' : undefined);
  }
}

/** `ui-link-rows` — the list that holds `ui-link-row`s (each row draws its own bottom rule). */
@Component({
  selector: 'ui-link-rows',
  host: { role: 'list', '[attr.aria-label]': 'label() || null' },
  template: `<ng-content />`,
  styles: `:host { display: block; }`,
})
export class UiLinkRows {
  readonly label = input('');
}
