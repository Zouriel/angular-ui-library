import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, computed, inject, input } from '@angular/core';
import { injectUiStrings, uiFormatString } from '@zouriel/ui';

export interface UiErrorSummaryItem {
  /** The id of the field the message is about; the link moves focus to it. */
  field: string;
  message: string;
}

/**
 * `ui-error-summary` — the box at the top of a hand-built form that lists its problems, each one a
 * link to its field (the form renderer has its own). Call `focus()` after a failed submit so screen
 * readers read it at once; a link click focuses the field itself, not just scrolls to it.
 *
 *   <ui-error-summary #summary [errors]="errors()" />   …   summary.focus()
 */
@Component({
  selector: 'ui-error-summary',
  host: { '[hidden]': '!errors().length' },
  template: `
    @if (errors().length) {
      <div class="box" role="alert" tabindex="-1" [attr.aria-labelledby]="headingId">
        <h2 class="title" [id]="headingId">{{ heading() }}</h2>
        <ul role="list">
          @for (item of errors(); track item.field + item.message) {
            <li><a [href]="'#' + item.field" (click)="goTo($event, item.field)">{{ item.message }}</a></li>
          }
        </ul>
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    :host([hidden]) { display: none; }
    .box {
      padding: var(--ui-space-4); border: 2px solid var(--ui-color-danger); border-inline-start-width: 6px;
      border-radius: var(--ui-radius-sm); background: var(--ui-color-surface); font-family: var(--ui-font-default);
    }
    .box:focus { outline: none; }
    .box:focus-visible { box-shadow: var(--ui-focus-ring); }
    .title { margin: 0 0 var(--ui-space-2); font-size: var(--ui-font-size-lg); font-weight: 600; color: var(--ui-color-text); }
    ul { margin: 0; padding-inline-start: var(--ui-space-5); display: flex; flex-direction: column; gap: var(--ui-space-1); }
    a { color: var(--ui-color-danger); font-weight: 600; text-underline-offset: 2px; border-radius: var(--ui-radius-xs); }
    a:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
  `,
})
export class UiErrorSummary {
  readonly errors = input<UiErrorSummaryItem[]>([]);
  /** Overrides the "There is a problem / There are {n} problems" heading. */
  readonly title = input('');
  private readonly strings = injectUiStrings();
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private static seq = 0;
  protected readonly headingId = `ui-error-summary-${UiErrorSummary.seq++}`;

  protected readonly heading = computed(() => {
    const n = this.errors().length;
    return this.title() || (n === 1 ? this.strings.problemOne : uiFormatString(this.strings.problemMany, { n }));
  });

  /** Move focus to the summary (after a failed submit; render the errors first). */
  focus(): void {
    this.host.nativeElement.querySelector<HTMLElement>('.box')?.focus();
  }

  protected goTo(event: MouseEvent, field: string): void {
    const target = this.doc.getElementById(field);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView?.({ block: 'center' });
    target.focus();
  }
}
