import { Component, computed, input, model } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon';
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon';
import { injectUiLinkNavigator, injectUiStrings, uiFollowLink, uiFormatString } from '@zouriel/ui';
import { UiDatePipe } from '@zouriel/ui/datepicker';

/** The colour of a row's type label (a job, a tender, a lease notice…). */
export type UiDeadlineTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** Where a row stands against its closing date. */
export interface UiDeadlineState {
  /** Whole days from `today` to the closing date: 0 on the day, negative once it has passed. */
  days: number;
  open: boolean;
  /** Open and closing within `soonDays`. */
  soon: boolean;
}

/** Days from `today` to `closes` (both ISO `YYYY-MM-DD`, local days), and whether it is still open or closing soon. */
export function uiDeadlineState(closes: string, today: string, soonDays = 7): UiDeadlineState {
  const day = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  const days = Math.round((day(closes) - day(today)) / 86_400_000);
  return { days, open: days >= 0, soon: days >= 0 && days <= soonDays };
}

function localIsoToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * `ui-deadline-row` — one notice with a closing date (a vacancy, a tender, a call for bids): a type label in its
 * tone, the title, a meta line (office · reference), an amount with its label (Salary, Bid security), the date
 * it was published and the closing date with the days left ("12 days left", "Closes today", "Closed"), worked out
 * from `closes` and `today`; within `soonDays` the countdown turns the danger colour. Dates are written in the
 * language in effect (Dhivehi month names included). Use inside `ui-deadline-list`.
 *
 * - `layout="expand"` (default): the row opens in place (a native disclosure) to show its projected details and
 *   actions; `[(open)]` to open one from the address. Closed rows are muted.
 * - `layout="link"`: the whole row is one link (`href`) in columns from 768px (type · title · amount · dates ·
 *   arrow), stacked on phones: a short list on a home page.
 */
@Component({
  selector: 'ui-deadline-row',
  imports: [HugeiconsIconComponent, NgTemplateOutlet, UiDatePipe],
  host: {
    role: 'listitem',
    '[attr.data-layout]': 'layout()',
    '[attr.data-closed]': 'state().open ? null : ""',
  },
  template: `
    <ng-template #typeTpl>
      @if (type()) {
        <span class="type" [attr.data-tone]="typeTone()">{{ type() }}</span>
      }
    </ng-template>
    @if (layout() === 'link') {
      <a class="line" [attr.href]="href()" (click)="follow($event)">
        <span class="c-type"><ng-container [ngTemplateOutlet]="typeTpl" /></span>
        <span class="c-main"
          ><span class="title">{{ title() }}</span>
          @if (meta()) {
            <span class="meta">{{ meta() }}</span>
          }
        </span>
        <span class="c-amount">
          @if (amount()) {
            @if (amountLabel()) {
              <span class="meta">{{ amountLabel() }}</span>
            }
            <span class="amount">{{ amount() }}</span>
          }
        </span>
        <span class="c-when">
          <span class="closes" [class.soon]="state().soon">{{ closingLine() }}</span>
          @if (published()) {
            <span class="meta"
              >{{ strings.deadlinePublished }} {{ published() | uiDate: true }}</span
            >
          }
        </span>
        <hugeicons-icon
          class="go"
          [icon]="arrowIcon"
          [size]="18"
          [strokeWidth]="1.8"
          aria-hidden="true"
        />
      </a>
    } @else {
      <details class="disclosure" [open]="open()" (toggle)="toggled($event)">
        <summary class="sum">
          <span class="s-main">
            <ng-container [ngTemplateOutlet]="typeTpl" />
            <span class="title">{{ title() }}</span>
            @if (meta()) {
              <span class="meta">{{ meta() }}</span>
            }
            @if (published()) {
              <span class="meta">{{ strings.deadlinePublished }} {{ published() | uiDate }}</span>
            }
            @if (amount()) {
              <span class="amount">{{ amount() }}</span>
            }
          </span>
          <span class="s-when">
            <b class="date">{{ state().open ? (closes() | uiDate) : strings.deadlineClosed }}</b>
            <span class="left" [class.soon]="state().soon">{{
              state().open ? countdown() : (closes() | uiDate)
            }}</span>
          </span>
          <hugeicons-icon
            class="chev"
            [icon]="chevIcon"
            [size]="18"
            [strokeWidth]="1.8"
            aria-hidden="true"
          />
        </summary>
        <div class="body"><ng-content /></div>
      </details>
    }
  `,
  styles: `
    :host {
      display: block;
      border-block-end: 1px solid var(--ui-color-border);
      font-family: var(--ui-font-default);
      color: var(--ui-color-text);
    }
    .type {
      display: block;
      font-size: var(--ui-font-size-sm);
      font-weight: 600;
      line-height: 1.3;
      color: var(--ui-color-primary);
    }
    .type[data-tone='success'] {
      color: var(--ui-color-success);
    }
    .type[data-tone='warning'] {
      color: var(--ui-color-warning);
    }
    .type[data-tone='danger'] {
      color: var(--ui-color-danger);
    }
    .type[data-tone='info'] {
      color: var(--ui-color-info);
    }
    .type[data-tone='neutral'] {
      color: var(--ui-color-text-muted);
    }
    .title {
      display: block;
      font-weight: 600;
      font-size: var(--ui-font-size-md);
      line-height: 1.35;
    }
    .meta {
      display: block;
      font-size: var(--ui-font-size-sm);
      line-height: 1.4;
      color: var(--ui-color-text-muted);
    }
    .amount {
      display: block;
      font-weight: 600;
      font-size: var(--ui-font-size-sm);
      line-height: 1.4;
    }
    .soon {
      color: var(--ui-color-danger);
    }

    /* expand */
    .disclosure {
      display: block;
    }
    .sum {
      display: flex;
      align-items: flex-start;
      gap: var(--ui-space-4);
      padding: var(--ui-space-4) var(--ui-space-1);
      cursor: pointer;
      list-style: none;
    }
    .sum::-webkit-details-marker {
      display: none;
    }
    .sum:hover .title {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    .sum:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
      border-radius: var(--ui-radius-sm);
    }
    .s-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .s-main .title {
      margin-block-start: 2px;
    }
    .s-main .amount {
      margin-block-start: var(--ui-space-1);
    }
    .s-when {
      flex: none;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 2px;
      text-align: end;
      padding-block-start: var(--ui-space-4);
    }
    .s-when .date {
      font-weight: 600;
      font-size: var(--ui-font-size-sm);
    }
    .s-when .left {
      font-size: var(--ui-font-size-sm);
      color: var(--ui-color-text-muted);
    }
    .s-when .left.soon {
      color: var(--ui-color-danger);
    }
    .chev {
      flex: none;
      margin-block-start: var(--ui-space-4);
      color: var(--ui-color-text-muted);
    }
    .disclosure[open] .chev {
      transform: rotate(180deg);
    }
    .body {
      padding: 0 var(--ui-space-1) var(--ui-space-5);
    }
    .body:empty {
      display: none;
    }
    :host([data-closed]) .title,
    :host([data-closed]) .type {
      color: var(--ui-color-text-muted);
    }
    @media (max-width: 599px) {
      .sum {
        flex-wrap: wrap;
        gap: var(--ui-space-2) var(--ui-space-3);
      }
      .s-main {
        flex-basis: calc(100% - 30px);
      }
      .chev {
        order: 1;
        margin-block-start: 0;
      }
      .s-when {
        order: 2;
        flex-basis: 100%;
        flex-direction: row;
        align-items: baseline;
        gap: var(--ui-space-2);
        padding: 0;
        text-align: start;
      }
    }

    /* link */
    .line {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: var(--ui-space-1) var(--ui-space-4);
      align-items: center;
      padding: var(--ui-space-4) var(--ui-space-1);
      color: inherit;
      text-decoration: none;
    }
    .line:hover .title {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    .line:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
      border-radius: var(--ui-radius-sm);
    }
    .c-type,
    .c-main,
    .c-amount,
    .c-when {
      grid-column: 1;
      min-width: 0;
    }
    .c-amount:empty {
      display: none;
    }
    .closes {
      display: block;
      font-size: var(--ui-font-size-sm);
      font-weight: 600;
    }
    .go {
      grid-column: 2;
      grid-row: 1 / span 4;
      color: var(--ui-color-text-muted);
    }
    .go:dir(rtl),
    :host-context([dir='rtl']) .go {
      transform: scaleX(-1);
    }
    @media (min-width: 768px) {
      .line {
        grid-template-columns: 7rem minmax(0, 2fr) minmax(0, 1.2fr) minmax(9rem, auto) auto;
        gap: var(--ui-space-5);
      }
      .c-type,
      .c-main,
      .c-amount,
      .c-when,
      .go {
        grid-column: auto;
        grid-row: auto;
      }
      .c-amount:empty {
        display: block;
      }
      .c-when {
        text-align: end;
      }
    }
    @media (forced-colors: active) {
      .soon {
        color: CanvasText;
        text-decoration: underline;
      }
    }
  `,
})
export class UiDeadlineRow {
  protected readonly strings = injectUiStrings();
  private readonly navigator = injectUiLinkNavigator();
  protected readonly arrowIcon = ArrowRight02Icon;
  protected readonly chevIcon = ArrowDown01Icon;

  readonly title = input.required<string>();
  /** The closing date, ISO `YYYY-MM-DD`. */
  readonly closes = input.required<string>();
  /** The kind of notice ("Job", "Tender"), shown above the title in `typeTone`. */
  readonly type = input<string | null | undefined>(null);
  readonly typeTone = input<UiDeadlineTone>('primary');
  /** A line under the title: who it is for and its reference. */
  readonly meta = input<string | null | undefined>(null);
  /** The date it was published, ISO `YYYY-MM-DD`. */
  readonly published = input<string | null | undefined>(null);
  /** A money figure or terms ("MVR 18,500 a month"), with `amountLabel` ("Salary") in the link layout. */
  readonly amount = input<string | null | undefined>(null);
  readonly amountLabel = input<string | null | undefined>(null);
  readonly layout = input<'expand' | 'link'>('expand');
  /** Where the row goes in the `link` layout. */
  readonly href = input<string | null>(null);
  /** Whether an `expand` row is open. */
  readonly open = model(false);
  /** Today, ISO `YYYY-MM-DD` (default: the device's local day); give the server's day to match its notion of open. */
  readonly today = input<string | null>(null);
  /** Days before closing that the countdown is drawn in the danger colour. */
  readonly soonDays = input(7);

  protected readonly state = computed(() =>
    uiDeadlineState(this.closes(), this.today() ?? localIsoToday(), this.soonDays()),
  );
  protected readonly countdown = computed(() => {
    const { days } = this.state();
    if (days === 0) return this.strings.deadlineClosesToday;
    if (days === 1) return this.strings.deadlineOneDayLeft;
    return uiFormatString(this.strings.deadlineDaysLeft, { n: days });
  });
  /** Formats the short closing date the same way the template's `uiDate` pipe does. */
  private readonly datePipe = new UiDatePipe();
  protected readonly closingLine = computed(() => {
    const { open, days } = this.state();
    if (!open) return this.strings.deadlineClosed;
    if (days === 0) return this.strings.deadlineClosesToday;
    return `${this.strings.deadlineCloses} ${this.datePipe.transform(this.closes(), true)}`;
  });

  protected toggled(event: Event): void {
    this.open.set((event.target as HTMLDetailsElement).open);
  }

  protected follow(event: MouseEvent): void {
    uiFollowLink(this.navigator, this.href(), event);
  }
}

/**
 * `ui-deadline-list` — a list of `ui-deadline-row`s between hairlines, named by `label`.
 *
 *   <ui-deadline-list label="Open notices">
 *     <ui-deadline-row type="Job" title="Civil engineer" meta="Planning section · JOB-41" closes="2026-12-22"
 *       published="2026-12-03" amount="18,500 a month">
 *       <p>What the job is…</p><ui-button href="/jobs/41/apply">Apply online</ui-button>
 *     </ui-deadline-row>
 *   </ui-deadline-list>
 */
@Component({
  selector: 'ui-deadline-list',
  template: `<div class="list" role="list" [attr.aria-label]="label() || null">
    <ng-content />
  </div>`,
  styles: `
    :host {
      display: block;
    }
    .list {
      border-block-start: 1px solid var(--ui-color-border);
    }
  `,
})
export class UiDeadlineList {
  readonly label = input<string | null>(null);
}
