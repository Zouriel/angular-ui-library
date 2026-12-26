import { Component, input, output } from '@angular/core';
import { injectUiLinkNavigator, injectUiStrings, uiFollowLink } from '@zouriel/ui';

export interface UiDescriptionItem {
  term: string;
  detail: string;
  /** Isolate the detail left-to-right (a reference, an amount, a phone number). */
  ltr?: boolean;
  /**
   * A "Change" action at the end of the row (a check-your-answers step). With `href` it is a link,
   * otherwise a button that emits `(action)`. Its accessible name adds the term ("Change plot number").
   */
  action?: { label?: string; href?: string };
  /**
   * The sum of the rows above it (0.129.0): term and detail in bold with a heavier rule above, as the total line
   * of a fee table. Usually the last item.
   */
  total?: boolean;
}

/** `ui-description-list` — key/value pairs (a semantic `<dl>`). */
@Component({
  selector: 'ui-description-list',
  template: `
    <dl class="ui-dl" [class.row]="layout() === 'row'" [class.ruled]="ruled()" [class.end]="detailAlign() === 'end'">
      @for (item of items(); track $index) {
        <div class="pair" [class.has-action]="!!item.action" [class.total]="!!item.total">
          <dt>{{ item.term }}</dt>
          <dd [attr.dir]="item.ltr ? 'ltr' : null" [class.ltr]="item.ltr">{{ item.detail }}</dd>
          @if (item.action; as act) {
            <dd class="act">
              @if (act.href) {
                <a [href]="act.href" (click)="follow($event, act.href)">{{ act.label || strings.change }}<span class="sr-only"> {{ item.term }}</span></a>
              } @else {
                <button type="button" (click)="action.emit(item)">{{ act.label || strings.change }}<span class="sr-only"> {{ item.term }}</span></button>
              }
            </dd>
          }
        </div>
      }
    </dl>
  `,
  styles: `
    :host { display: block; }
    .ui-dl { margin: 0; display: flex; flex-direction: column; gap: var(--ui-space-2); font-family: var(--ui-font-default); line-height: 1.35; }
    .pair { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .ui-dl.row .pair { flex-direction: row; align-items: baseline; gap: var(--ui-space-4); }
    .ui-dl.row dt { flex: none; min-width: 140px; }
    dt { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); margin: 0; }
    dd { margin: 0; min-width: 0; overflow-wrap: anywhere; font-size: var(--ui-font-size-md); color: var(--ui-color-text); }
    .ltr { unicode-bidi: isolate; }
    /* Stacked: each pair is a small group (a label over its value), so the groups stand a step apart, and an
       LTR-isolated value keeps to the start of the line, the right in RTL, like its term (UI audit 27 Dec 2026:
       8px between groups read as one block, and "MVR 750.00" sat at the left of a Dhivehi card). */
    .ui-dl:not(.row):not(.ruled) { gap: var(--ui-space-4); }
    .ui-dl:not(.row) dd.ltr { align-self: flex-start; }
    .ui-dl.ruled { gap: 0; border-top: 1px solid var(--ui-color-border); }
    .ui-dl.ruled .pair { padding-block: var(--ui-space-3); border-bottom: 1px solid var(--ui-color-border); }
    .ui-dl.row .pair.has-action dd:not(.act) { flex: 1; }
    /* detailAlign="end": the detail at the row's end (an amount column, a fee table). The term grows rather
       than the detail aligning its text, so an LTR-isolated amount still lands at the row end in RTL. */
    .ui-dl.row.end dt { flex: 1 1 auto; }
    .ui-dl.row.end dd:not(.act) { flex: 0 1 auto; }
    /* An amount or code at the row end stays on one line ("MVR 300.00", never "MVR 300.0" / "0"); the term wraps. */
    .ui-dl.row.end dd.ltr:not(.act) { flex: none; overflow-wrap: normal; white-space: nowrap; }
    .pair.total dt, .pair.total dd { font-weight: 700; color: var(--ui-color-text); font-size: var(--ui-font-size-md); }
    .pair.total { border-block-start: 2px solid var(--ui-color-text); padding-block-start: var(--ui-space-3); }
    .ui-dl.ruled .pair.total { border-block-start-width: 2px; border-block-start-style: solid; border-block-start-color: var(--ui-color-text); margin-block-start: -1px; }
    .act { flex: none; }
    .act a, .act button {
      font: inherit; font-size: var(--ui-font-size-sm); font-weight: 600; color: var(--ui-color-primary);
      background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-underline-offset: 2px;
      border-radius: var(--ui-radius-xs);
    }
    .act a:focus-visible, .act button:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    @media (pointer: coarse) { .act a, .act button { min-height: var(--ui-size-touch); display: inline-flex; align-items: center; } }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  `,
})
export class UiDescriptionList {
  items = input<UiDescriptionItem[]>([]);
  layout = input<'stacked' | 'row'>('row');
  /** Hairlines between the rows (a check-your-answers list). */
  ruled = input(false);
  /**
   * Where a row's detail sits (0.127.0). `'start'` (default): next to the term. `'end'`: at the end of the
   * row, so amounts line up in a column, as in a fee table. Only for `layout="row"`.
   */
  detailAlign = input<'start' | 'end'>('start');
  /** A row's button action was pressed (items whose action has no `href`). */
  action = output<UiDescriptionItem>();
  protected readonly strings = injectUiStrings();
  private readonly navigator = injectUiLinkNavigator();

  protected follow(event: MouseEvent, href: string): void {
    uiFollowLink(this.navigator, href, event);
  }
}
