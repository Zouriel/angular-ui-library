import { Component, computed, input, model } from '@angular/core';
import { UiScrollFade } from '@zouriel/ui/behaviors';

export interface UiTopicFilterItem {
  value: string;
  label: string;
  count?: number;
}

/**
 * `ui-topic-filter` — choose one topic of a directory. One state, two looks: a swipeable row of
 * chips on phones and a side list with counts from 1024px. The look not shown is `display: none`,
 * so only one set of buttons is ever in the tab order. The chip row fades out at an edge with more
 * chips past it (`uiScrollFade`), so a cut chip reads as "swipe for more".
 */
@Component({
  selector: 'ui-topic-filter',
  imports: [UiScrollFade],
  template: `
    <div class="chips" role="group" [attr.aria-label]="label()" uiScrollFade [uiScrollFadeSize]="40">
      @for (item of options(); track item.value) {
        <button type="button" [attr.aria-pressed]="value() === item.value" (click)="value.set(item.value)">
          {{ item.label }}@if (item.count !== undefined) {<span class="n">{{ item.count }}</span>}
        </button>
      }
    </div>
    <div class="side" role="group" [attr.aria-label]="label()">
      <ul role="list">
        @for (item of options(); track item.value) {
          <li>
            <button type="button" [attr.aria-pressed]="value() === item.value" (click)="value.set(item.value)">
              <span>{{ item.label }}</span>@if (item.count !== undefined) {<span class="n">{{ item.count }}</span>}
            </button>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    :host { display: block; font-family: var(--ui-font-default); }
    button { font: inherit; cursor: pointer; }
    button:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .n { color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); font-weight: 500; unicode-bidi: isolate; }

    .chips { display: flex; gap: var(--ui-space-2); overflow-x: auto; scrollbar-width: none; padding: 2px; }
    .chips::-webkit-scrollbar { display: none; }
    .chips button {
      flex: none; display: inline-flex; align-items: center; gap: var(--ui-space-2);
      min-height: var(--ui-size-touch); padding-inline: var(--ui-space-4);
      border: 1.5px solid var(--ui-color-border); border-radius: var(--ui-radius-pill);
      background: var(--ui-color-surface); color: var(--ui-color-text); font-weight: 600; white-space: nowrap;
    }
    .chips button:hover { border-color: var(--ui-color-text-secondary); }
    .chips button[aria-pressed="true"] { background: var(--ui-color-text); border-color: var(--ui-color-text); color: var(--ui-color-bg); }
    .chips button[aria-pressed="true"] .n { color: inherit; opacity: 0.8; }

    .side { display: none; }
    .side ul { list-style: none; margin: 0; padding: 0; }
    .side button {
      display: flex; justify-content: space-between; align-items: center; gap: var(--ui-space-3);
      width: 100%; min-height: 40px; padding: var(--ui-space-2) var(--ui-space-3);
      border: 0; border-radius: var(--ui-radius-sm); background: transparent;
      color: var(--ui-color-text-secondary); text-align: start; line-height: 1.3;
    }
    .side button:hover { background: var(--ui-color-surface-hover); }
    .side button[aria-pressed="true"] {
      background: color-mix(in srgb, var(--ui-color-primary) 10%, var(--ui-color-surface));
      color: var(--ui-color-primary); font-weight: 700;
    }
    @media (min-width: 1024px) {
      .chips { display: none; }
      .side { display: block; }
    }
  `,
})
export class UiTopicFilter {
  readonly topics = input<UiTopicFilterItem[]>([]);
  /** The chosen topic's value; '' is "all". */
  readonly value = model<string>('');
  readonly allLabel = input('All');
  /** The count shown beside "All" (none when null). */
  readonly total = input<number | null>(null);
  /** Accessible name of the group. */
  readonly label = input('Topics');

  protected readonly options = computed<UiTopicFilterItem[]>(() => {
    const total = this.total();
    return [{ value: '', label: this.allLabel(), ...(total === null ? {} : { count: total }) }, ...this.topics()];
  });
}
