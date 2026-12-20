import { Component, input } from '@angular/core';
/** The colour of a step card's tag. */
export type UiStepCardTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/**
 * `ui-step-card` — one step of a process shown as cards in a row ("Start a business: who does what"): the step
 * number in a filled circle, an optional tag at the end of that line naming who handles it, the title, the text
 * (projected) and an action at the bottom (`[step-actions]`), which lines up across the row. Use inside
 * `ui-step-cards`, which is an ordered list.
 *
 *   <ui-step-cards>
 *     <ui-step-card [number]="1" title="Find a plot" tag="City council">
 *       <p>Your land must be marked for this use…</p>
 *       <ui-link step-actions href="/plots">See the plots</ui-link>
 *     </ui-step-card>
 *   </ui-step-cards>
 */
@Component({
  selector: 'ui-step-card',
  host: { role: 'listitem' },
  template: `
    <div class="card">
      <div class="top">
        <span class="number" aria-hidden="true">{{ number() }}</span>
        @if (tag()) {
          <span class="tag" [attr.data-tone]="tagTone()">{{ tag() }}</span>
        }
      </div>
      <!-- prettier-ignore -->
      <h3 class="title"><span class="sr-only">{{ number() }}. </span>{{ title() }}</h3>
      <div class="text"><ng-content /></div>
      <div class="actions"><ng-content select="[step-actions]" /></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: var(--ui-space-2);
      block-size: 100%;
      box-sizing: border-box;
      padding: var(--ui-space-4);
      background: var(--ui-color-surface);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius-lg);
      font-family: var(--ui-font-default);
      color: var(--ui-color-text);
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-2);
      margin-block-end: var(--ui-space-1);
    }
    .number {
      display: inline-grid;
      place-items: center;
      flex: none;
      inline-size: 28px;
      block-size: 28px;
      border-radius: 50%;
      background: var(--ui-color-text);
      color: var(--ui-color-surface);
      font-size: var(--ui-font-size-sm);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    /* The tag's words lean toward the text colour so they stay readable on the tone's light fill. */
    .tag {
      min-width: 0;
      padding: 2px var(--ui-space-2);
      border-radius: var(--ui-radius-pill);
      font-size: var(--ui-font-size-sm);
      font-weight: 500;
      line-height: 1.3;
      text-align: center;
      background: color-mix(in srgb, var(--ui-color-primary) 10%, var(--ui-color-surface));
      color: color-mix(in srgb, var(--ui-color-primary) 70%, var(--ui-color-text));
    }
    .tag[data-tone='success'] {
      background: var(--ui-color-success-subtle);
      color: color-mix(in srgb, var(--ui-color-success) 60%, var(--ui-color-text));
    }
    .tag[data-tone='warning'] {
      background: var(--ui-color-warning-subtle);
      color: color-mix(in srgb, var(--ui-color-warning) 60%, var(--ui-color-text));
    }
    .tag[data-tone='danger'] {
      background: var(--ui-color-danger-subtle);
      color: color-mix(in srgb, var(--ui-color-danger) 60%, var(--ui-color-text));
    }
    .tag[data-tone='info'] {
      background: var(--ui-color-info-subtle);
      color: color-mix(in srgb, var(--ui-color-info) 60%, var(--ui-color-text));
    }
    .tag[data-tone='neutral'] {
      background: var(--ui-color-neutral-subtle);
      color: var(--ui-color-text);
    }
    .title {
      margin: 0;
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-md);
      font-weight: 600;
      line-height: 1.3;
    }
    .text {
      font-size: var(--ui-font-size-sm);
      line-height: 1.5;
      color: var(--ui-color-text-secondary);
    }
    .text ::ng-deep p {
      margin: 0;
    }
    .actions {
      margin-block-start: auto;
      padding-block-start: var(--ui-space-2);
    }
    .actions:empty {
      display: none;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  `,
})
export class UiStepCard {
  readonly number = input.required<number | string>();
  readonly title = input.required<string>();
  /** Who handles this step ("City council", "Tax office"), as a tag beside the number. */
  readonly tag = input<string | null | undefined>(null);
  readonly tagTone = input<UiStepCardTone>('primary');
}

/**
 * `ui-step-cards` — an ordered row of `ui-step-card`s: one column on phones, two from 600px, three from 900px and
 * `columns` (default 5) from 1100px, every card the height of its row.
 */
@Component({
  selector: 'ui-step-cards',
  host: { '[style.--ui-step-cards]': 'columns()' },
  template: `<div class="grid" role="list" [attr.aria-label]="label() || null">
    <ng-content />
  </div>`,
  styles: `
    :host {
      display: block;
    }
    .grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--ui-space-3);
    }
    @media (min-width: 600px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (min-width: 900px) {
      .grid {
        grid-template-columns: repeat(min(3, var(--ui-step-cards)), minmax(0, 1fr));
      }
    }
    @media (min-width: 1100px) {
      .grid {
        grid-template-columns: repeat(var(--ui-step-cards), minmax(0, 1fr));
      }
    }
  `,
})
export class UiStepCards {
  readonly columns = input(5);
  readonly label = input<string | null>(null);
}
