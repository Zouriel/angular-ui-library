import { Component, LOCALE_ID, computed, inject, input } from '@angular/core';
import { injectUiStrings } from '@zouriel/ui';

/**
 * `ui-date-tile` — a calendar date as a small block: the month, short and in capitals, over a large day number (a
 * meeting's or an event's date beside its title). The month comes from the library strings when they name the
 * months (Dhivehi), else from the app's locale. The block is decorative unless `label` is given; give the full date in
 * the text beside it.
 *
 *   <ui-date-tile date="2026-12-20" />
 */
@Component({
  selector: 'ui-date-tile',
  host: {
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
  template: `<span class="month">{{ month() }}</span
    ><b class="day">{{ day() }}</b>`,
  styles: `
    :host {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex: none;
      min-inline-size: 3.5rem;
      padding: var(--ui-space-2) var(--ui-space-3);
      box-sizing: border-box;
      border-radius: var(--ui-radius);
      background: var(--ui-color-surface);
      color: var(--ui-color-text);
      border: 1px solid var(--ui-color-border);
      font-family: var(--ui-font-default);
      line-height: 1.1;
    }
    .month {
      font-size: var(--ui-font-size-sm);
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--ui-color-danger);
    }
    :host-context([lang='dv']) .month {
      letter-spacing: 0;
    }
    .day {
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-title);
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class UiDateTile {
  private readonly strings = injectUiStrings();
  private readonly locale = inject(LOCALE_ID, { optional: true }) ?? 'en-US';
  /** The date, ISO `YYYY-MM-DD` (a date-time is cut to its day). */
  readonly date = input.required<string>();
  /** An accessible name ("20 December 2026"); without it the tile is hidden from assistive technology. */
  readonly label = input<string | null>(null);

  private readonly parts = computed(() => this.date().slice(0, 10).split('-').map(Number));
  protected readonly day = computed(() => String(this.parts()[2] ?? ''));
  protected readonly month = computed(() => {
    const [y, m] = this.parts();
    const named = this.strings.monthsShort?.length === 12 ? this.strings.monthsShort : null;
    return named
      ? named[m - 1]
      : new Intl.DateTimeFormat(this.locale, { month: 'short' }).format(new Date(y, m - 1, 1));
  });
}
