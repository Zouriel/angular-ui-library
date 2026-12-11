import { Component, input } from '@angular/core';
import { type IconSvgObject } from '@hugeicons/angular';
import { UiIconTile } from './icon-tile';

/**
 * `ui-goal-list` — a responsive list of goals, with an optional heading.
 *
 *   <ui-goal-list heading="Eight goals for the city">
 *     <ui-goal [number]="1" title="Employment for all" />
 *   </ui-goal-list>
 *
 * `columns` sets how many goals share a row on wide screens (2 from 600px either way); `ruled="false"` drops the
 * hairline above, for a short numbered list inside running text (three points under an introduction).
 */
@Component({
  selector: 'ui-goal-list',
  host: { '[attr.data-columns]': 'columns()', '[attr.data-ruled]': 'ruled()' },
  template: `
    @if (heading()) {
      @switch (headingLevel()) {
        @case (2) { <h2 class="heading">{{ heading() }}</h2> }
        @case (3) { <h3 class="heading">{{ heading() }}</h3> }
        @case (4) { <h4 class="heading">{{ heading() }}</h4> }
      }
    }
    <div class="items" role="list"><ng-content /></div>
  `,
  styles: `
    :host { display: block; border-block-start: 1px solid var(--ui-color-border); padding-block-start: var(--ui-space-6); }
    .heading { margin: 0 0 var(--ui-space-4); font-family: var(--ui-font-display); font-size: var(--ui-font-size-h5); font-weight: 600; color: var(--ui-color-text); }
    .items { display: grid; grid-template-columns: 1fr; gap: var(--ui-space-3) var(--ui-space-5); }
    @media (min-width: 600px) { .items { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (min-width: 1024px) {
      :host([data-columns="3"]) .items { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      :host([data-columns="4"]) .items { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
    :host([data-ruled="false"]) { border-block-start: 0; padding-block-start: 0; }
  `,
})
export class UiGoalList {
  readonly heading = input<string | null>();
  readonly headingLevel = input<2 | 3 | 4>(3);
  readonly columns = input<2 | 3 | 4>(4);
  readonly ruled = input(true);
}

@Component({
  selector: 'ui-goal',
  imports: [UiIconTile],
  host: { role: 'listitem' },
  template: `
    @if (icon()) { <ui-icon-tile [icon]="icon()!" size="sm" /> }
    <div>
      <span class="number"><bdi dir="ltr">{{ number().toString().padStart(2, '0') }}</bdi></span>
      <span class="title">{{ title() }}</span>
      @if (description()) { <span class="description">{{ description() }}</span> }
    </div>
  `,
  styles: `
    :host { display: flex; align-items: flex-start; gap: var(--ui-space-3); }
    .number { display: block; font-size: var(--ui-font-size-sm); font-style: italic; font-weight: 500; color: var(--ui-color-primary); }
    .title { display: block; font-weight: 500; color: var(--ui-color-text); }
    .description { display: block; color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); margin-block-start: var(--ui-space-1); }
  `,
})
export class UiGoal {
  readonly number = input.required<number>();
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
  readonly icon = input<IconSvgObject | null>(null);
}
