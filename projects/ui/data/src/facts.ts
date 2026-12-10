import { Component, input } from '@angular/core';
import { HugeiconsIconComponent, type IconSvgObject } from '@hugeicons/angular';

export interface UiFact {
  label: string;
  value: string;
  icon?: IconSvgObject;
  /** Isolate the value left-to-right (a fee, a time, a reference) so it never flips in RTL. */
  ltr?: boolean;
}

/**
 * `ui-facts` — the key facts under a service's title (time, fee, sign-in, where) in one ruled box:
 * stacked rows on phones, `columns` side by side from 768px. A real description list: each fact is a
 * `div` group of `dt` + `dd`; the icon is a decorative trailing `dd` placed first by the grid.
 */
@Component({
  selector: 'ui-facts',
  imports: [HugeiconsIconComponent],
  template: `
    <dl class="facts" [style.--facts-cols]="columns()" [attr.data-columns]="columns()">
      @for (item of items(); track item.label) {
        <div class="fact" [class.has-icon]="!!item.icon">
          <dt>{{ item.label }}</dt>
          <dd class="value" [attr.dir]="item.ltr ? 'ltr' : null" [class.ltr]="item.ltr">{{ item.value }}</dd>
          @if (item.icon) {
            <dd class="icon" aria-hidden="true"><hugeicons-icon [icon]="item.icon" [size]="20" [strokeWidth]="1.8" /></dd>
          }
        </div>
      }
    </dl>
  `,
  styles: `
    :host { display: block; }
    .facts {
      display: grid; grid-template-columns: 1fr; margin: 0;
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg);
      background: var(--ui-color-surface); overflow: hidden; font-family: var(--ui-font-default);
    }
    .fact {
      display: grid; grid-template-columns: minmax(0, 1fr); column-gap: var(--ui-space-3);
      padding: var(--ui-space-3) var(--ui-space-4); align-content: start;
    }
    .fact.has-icon { grid-template-columns: auto minmax(0, 1fr); }
    .fact.has-icon dt, .fact.has-icon .value { grid-column: 2; }
    .icon { grid-column: 1; grid-row: 1 / span 2; margin: 0; padding-top: 2px; color: var(--ui-color-primary); }
    .fact + .fact { border-top: 1px solid var(--ui-color-border); }
    dt { margin: 0; color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); }
    .value { margin: 0; color: var(--ui-color-text); font-weight: 600; line-height: 1.35; }
    .ltr { unicode-bidi: isolate; }

    @media (min-width: 768px) {
      .facts { grid-template-columns: repeat(var(--facts-cols), minmax(0, 1fr)); }
      .fact.has-icon { grid-template-columns: minmax(0, 1fr); row-gap: var(--ui-space-1); }
      .fact.has-icon dt, .fact.has-icon .value { grid-column: 1; }
      .fact.has-icon .icon { grid-column: 1; grid-row: 1; padding: 0 0 var(--ui-space-1); }
      .fact.has-icon dt { grid-row: 2; }
      .fact.has-icon .value { grid-row: 3; }
      .fact + .fact { border-top: 0; border-inline-start: 1px solid var(--ui-color-border); }
      .facts[data-columns="2"] .fact:nth-child(odd) { border-inline-start: 0; }
      .facts[data-columns="2"] .fact:nth-child(n + 3) { border-top: 1px solid var(--ui-color-border); }
    }
  `,
})
export class UiFacts {
  readonly items = input<UiFact[]>([]);
  /** Facts side by side from 768px: 4 in one row, or 2 per row. */
  readonly columns = input<2 | 4>(4);
}
