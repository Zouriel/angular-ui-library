import { Component, input } from '@angular/core';

/** One number of a `ui-contact-list`. */
export interface UiContactItem {
  /** Who answers ("Ambulance"). */
  label: string;
  /** The number as people dial it ("102", "+960 688 5000"). */
  value: string;
  /** Where the link goes; default `tel:` with the number's spaces removed. */
  href?: string;
}

/**
 * `ui-contact-list` — key phone numbers, one row each: the name at the start and the number, large, at the end as a
 * `tel:` link kept left to right (so "+960 688 5000" never flips in Dhivehi). An optional heading names the list.
 * It reads only the theme's semantic colours, so inside `ui-theme-provider` with a dark theme on a card it is the
 * dark "In an emergency" box.
 *
 *   <ui-contact-list heading="In an emergency" [items]="[{ label: 'Ambulance', value: '102' }]" />
 */
@Component({
  selector: 'ui-contact-list',
  template: `
    @if (heading()) {
      <h3 class="heading" [id]="id">{{ heading() }}</h3>
    }
    <ul class="list" role="list" [attr.aria-labelledby]="heading() ? id : null">
      @for (item of items(); track item.label + item.value) {
        <li class="row">
          <span class="label">{{ item.label }}</span>
          <a class="value" dir="ltr" [href]="item.href || telHref(item.value)">{{ item.value }}</a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      font-family: var(--ui-font-default);
      color: var(--ui-color-text);
    }
    .heading {
      margin: 0 0 var(--ui-space-3);
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-lg);
      font-weight: 600;
    }
    .list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: var(--ui-space-4);
      padding-block: var(--ui-space-2);
      border-block-end: 1px solid var(--ui-color-border);
    }
    .row:last-child {
      border-block-end: 0;
    }
    .label {
      min-width: 0;
      color: var(--ui-color-text-secondary);
    }
    .value {
      flex: none;
      unicode-bidi: isolate;
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-lg);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--ui-color-text);
      text-decoration: none;
      border-radius: var(--ui-radius-xs);
    }
    .value:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    .value:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
    }
    @media (pointer: coarse) {
      .value {
        min-height: var(--ui-size-touch);
        display: inline-flex;
        align-items: center;
      }
    }
  `,
})
export class UiContactList {
  protected readonly id = `ui-contact-list-${++seq}`;
  readonly items = input<UiContactItem[]>([]);
  readonly heading = input<string | null>(null);

  protected telHref(value: string): string {
    return `tel:${value.replace(/\s+/g, '')}`;
  }
}

let seq = 0;
