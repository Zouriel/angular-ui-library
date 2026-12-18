import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UiCell, UiTable, UiRowAction, type UiColumn } from './table';

/**
 * Row actions. The table's other columns read values out of a row; these do something to it, which
 * is why they are buttons and not formatters — and why the things worth pinning are the ones a
 * formatter could never have got right: the trailing column appearing only when there is something
 * to put in it, the empty row still spanning the whole table, and a per-row disable.
 */
describe('UiTable row actions', () => {
  type Guest = Record<string, unknown> & { id: string; name: string; email: string | null };

  let fixture: ComponentFixture<UiTable<Guest>>;
  const rows: Guest[] = [
    { id: '1', name: 'Ali', email: 'ali@example.com' },
    { id: '2', name: 'Mariyam', email: null },
  ];

  function buttons(label: string): HTMLButtonElement[] {
    return [...fixture.nativeElement.querySelectorAll('td.acts .act')].filter(
      (b) => (b as HTMLElement).textContent?.trim() === label,
    ) as HTMLButtonElement[];
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [UiTable] }).compileComponents();
    fixture = TestBed.createComponent(UiTable<Guest>);
    fixture.componentRef.setInput('columns', [{ key: 'name', header: 'Guest' }]);
    fixture.componentRef.setInput('data', rows);
    fixture.detectChanges();
  });

  function withActions(actions: UiRowAction<Guest>[]): void {
    fixture.componentRef.setInput('actions', actions);
    fixture.detectChanges();
  }

  it('adds no column at all when there are no actions', () => {
    expect(fixture.nativeElement.querySelector('th.acts')).toBeNull();
    expect(fixture.nativeElement.querySelector('td.acts')).toBeNull();
  });

  it('gives every row its own button, and hands back the row it belongs to', () => {
    const edited: Guest[] = [];
    withActions([{ label: 'Edit', run: (row) => edited.push(row) }]);

    expect(buttons('Edit')).toHaveLength(2);
    buttons('Edit')[1].click();
    expect(edited).toEqual([rows[1]]);
  });

  /** The whole reason this is a button and not a formatted string. */
  it('keeps neighbouring actions space-2 apart', () => {
    withActions([{ label: 'Edit', run: () => {} }, { label: 'Remove', run: () => {} }]);

    const [edit] = buttons('Edit');
    const [remove] = buttons('Remove');
    expect(edit.nextElementSibling).toBe(remove);
    // A flex gap between them, not margins (which went the wrong way in RTL).
    const row = edit.parentElement!;
    expect(getComputedStyle(row).display).toBe('flex');
    expect(getComputedStyle(row).gap).toBe('var(--ui-space-2)');
    expect(getComputedStyle(remove).marginLeft).toBe('');
  });

  it('can be unavailable for one row and not another', () => {
    withActions([{ label: 'Resend', run: () => {}, disabled: (row) => !row.email }]);

    expect(buttons('Resend')[0].disabled).toBe(false);
    expect(buttons('Resend')[1].disabled).toBe(true);
  });

  it('names the row for a screen reader when asked to', () => {
    withActions([{ label: 'Edit', run: () => {}, ariaLabel: (row) => `Edit ${row.name}` }]);
    expect(buttons('Edit')[0].getAttribute('aria-label')).toBe('Edit Ali');
  });

  /**
   * The empty row spans the table by a count, so a column added beside it has to be counted too —
   * otherwise "No data" stops short and the layout breaks exactly when there is nothing to look at.
   */
  it('keeps the empty row spanning the whole table', () => {
    withActions([{ label: 'Edit', run: () => {} }]);
    fixture.componentRef.setInput('data', []);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty').getAttribute('colspan')).toBe('2');

    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.empty').getAttribute('colspan')).toBe('3');
  });

  /**
   * The heading is an attribute, and it has to stay one.
   *
   * <p>Written as a visually-hidden span it is position:absolute with nothing positioned above it,
   * so its containing block is the document rather than the table's own scroller. overflow:auto
   * cannot clip it, its static position sits wherever a wide table puts it, and the PAGE grows to
   * contain it — a 360px viewport measured 869px of document, which on a phone reads as a narrow
   * content column beside a full-width fixed bar. No element in this cell, and nothing to escape.</p>
   */
  it('names the column without putting an element in the cell', () => {
    withActions([{ label: 'Edit', run: () => {} }]);
    const head = fixture.nativeElement.querySelector('th.acts');

    expect(head.getAttribute('aria-label')).toBe('Actions');
    expect(head.children.length).toBe(0);
    expect(head.textContent.trim()).toBe('');
  });
});

describe('UiTable sorting and selection', () => {
  type Item = Record<string, unknown> & { name: string; qty: number | null };
  const a: Item = { name: 'banana', qty: 10 };
  const b: Item = { name: 'Apple', qty: 2 };
  const c: Item = { name: 'item 10', qty: null };
  const d: Item = { name: 'item 9', qty: 1 };
  let fixture: ComponentFixture<UiTable<Item>>;
  const el = () => fixture.nativeElement as HTMLElement;
  const names = () => [...el().querySelectorAll('tbody tr')].map((tr) => tr.querySelectorAll('td')[0]?.textContent?.trim());
  const sortButton = (i: number) => el().querySelectorAll<HTMLButtonElement>('th .sort')[i];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [UiTable] }).compileComponents();
    fixture = TestBed.createComponent(UiTable<Item>);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Name', sortable: true },
      { key: 'qty', header: 'Qty', sortable: true },
    ]);
    fixture.componentRef.setInput('data', [a, b, c, d]);
    fixture.detectChanges();
  });

  it('sorts text case-insensitively and numbers inside text in numeric order', () => {
    sortButton(0).click();
    fixture.detectChanges();
    expect(names()).toEqual(['Apple', 'banana', 'item 9', 'item 10']);
    expect(el().querySelectorAll('th')[0].getAttribute('aria-sort')).toBe('ascending');
  });

  it('cycles ascending, descending, unsorted; numbers compare as numbers and empties go last', () => {
    const click = () => { sortButton(1).click(); fixture.detectChanges(); };
    click();
    expect(names()).toEqual(['item 9', 'Apple', 'banana', 'item 10']);
    click();
    expect(names()).toEqual(['banana', 'Apple', 'item 9', 'item 10']);
    expect(el().querySelectorAll('th')[1].getAttribute('aria-sort')).toBe('descending');
    click();
    expect(names()).toEqual(['banana', 'Apple', 'item 10', 'item 9']);
    expect(el().querySelectorAll('th')[1].hasAttribute('aria-sort')).toBe(false);
  });

  it('draws the sort indicator as an icon, not a text glyph', () => {
    const btn = sortButton(0);
    expect(btn.querySelector('svg.arrow')).not.toBeNull();
    expect(btn.textContent?.trim()).toBe('Name');
  });

  it('forgets selected rows that leave the data', () => {
    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();
    const emitted: Item[][] = [];
    fixture.componentInstance.selectionChange.subscribe((rows) => emitted.push(rows));
    const all = el().querySelector<HTMLInputElement>('thead input')!;
    all.click();
    fixture.detectChanges();
    expect(emitted.at(-1)).toHaveLength(4);

    fixture.componentRef.setInput('data', [a, b]);
    fixture.detectChanges();
    expect(all.checked).toBe(true);
    expect(all.indeterminate).toBe(false);

    el().querySelectorAll<HTMLInputElement>('tbody input')[0].click();
    fixture.detectChanges();
    expect(emitted.at(-1)).toEqual([b]);
    expect(all.indeterminate).toBe(true);
  });
});

/** Custom cells: a `uiCell` template draws one column instead of `format` or the plain value. */
describe('UiTable uiCell templates', () => {
  type Row = Record<string, unknown> & { name: string; rsvp: string; n: number };

  @Component({
    imports: [UiTable, UiCell],
    template: `
      <ui-table [columns]="cols" [data]="rows">
        <ng-template uiCell="rsvp" let-row let-value="value">
          <span class="pill" [attr.data-name]="row.name">{{ value }}!</span>
        </ng-template>
      </ui-table>`,
  })
  class Host {
    cols: UiColumn<Row>[] = [
      { key: 'name', header: 'Guest', sortable: true },
      { key: 'rsvp', header: 'RSVP', format: () => 'never shown' },
      { key: 'n', header: 'Seats', sortable: true, format: (v) => `${v} seats` },
    ];
    rows: Row[] = [
      { name: 'Mariyam', rsvp: 'yes', n: 2 },
      { name: 'Ali', rsvp: 'no', n: 1 },
    ];
  }

  function cellsOf(f: ComponentFixture<Host>, col: number): string[] {
    return [...f.nativeElement.querySelectorAll('tbody tr')].map((tr) => (tr as HTMLElement).children[col].textContent!.trim());
  }

  it('draws the template for its column, with the row and the value; other columns keep format', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const pills = [...f.nativeElement.querySelectorAll('td .pill')] as HTMLElement[];
    expect(pills.map((p) => p.textContent!.trim())).toEqual(['yes!', 'no!']);
    expect(pills.map((p) => p.dataset['name'])).toEqual(['Mariyam', 'Ali']);
    expect(cellsOf(f, 1)).toEqual(['yes!', 'no!']);
    expect(cellsOf(f, 2)).toEqual(['2 seats', '1 seats']);
  });

  it('keeps sorting by the raw values, carrying the custom cells with their rows', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    (f.nativeElement.querySelector('th button.sort') as HTMLButtonElement).click();
    f.detectChanges();
    expect(cellsOf(f, 0)).toEqual(['Ali', 'Mariyam']);
    expect(cellsOf(f, 1)).toEqual(['no!', 'yes!']);
  });
});

/**
 * Crowded tables (2026-11-13 UI audit): a guest list with a few long question headings was 1279px wide in a
 * 1082px box, so its last columns were cut off while names and "Not sent yet" broke onto one word per line.
 * Headings now wrap; a column can keep its cells on one line or keep a minimum width.
 */
describe('UiTable crowded columns', () => {
  type Row = Record<string, unknown> & { name: string; status: string };
  const css = (UiTable as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('').replace(/\s+/g, ' ');

  it('lets headings wrap rather than forcing the column as wide as its heading', () => {
    const head = css.match(/thead\[[^\]]*\] th\[[^\]]*\] \{([^}]*)\}/)?.[1] ?? '';
    expect(head).toContain('font-weight: 600');
    expect(head).not.toContain('white-space: nowrap');
  });

  it('keeps a nowrap column on one line and gives a minWidth column its width, heading and cells', async () => {
    await TestBed.configureTestingModule({ imports: [UiTable] }).compileComponents();
    const fixture = TestBed.createComponent(UiTable<Row>);
    const cols: UiColumn<Row>[] = [
      { key: 'name', header: 'Guest', minWidth: '9rem' },
      { key: 'status', header: 'Status', nowrap: true },
    ];
    fixture.componentRef.setInput('columns', cols);
    fixture.componentRef.setInput('data', [{ name: 'Mariyam Naseer', status: 'Not sent yet' }]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const [nameTh, statusTh] = [...el.querySelectorAll<HTMLElement>('thead th')];
    const [nameTd, statusTd] = [...el.querySelectorAll<HTMLElement>('tbody td')];
    expect(nameTh.style.minWidth).toBe('9rem');
    expect(statusTh.style.minWidth).toBe('');
    expect(statusTh.classList.contains('nowrap')).toBe(true);
    expect(statusTd.classList.contains('nowrap')).toBe(true);
    expect(nameTd.classList.contains('nowrap')).toBe(false);
    expect(css).toMatch(/th\.nowrap\[[^\]]*\], td\.nowrap\[[^\]]*\] \{ white-space: nowrap; \}/);
  });
});

/** 0.87.0: rows that open something, without breaking the buttons and links inside them. */
describe('UiTable row activation', () => {
  type Req = Record<string, unknown> & { ref: string; title: string };
  const rows: Req[] = [{ ref: 'HR-1', title: 'Clerk' }, { ref: 'HR-2', title: 'Driver' }];

  @Component({
    imports: [UiTable, UiCell],
    template: `
      <ui-table [columns]="cols" [data]="rows" [activatable]="activatable" [rowLabel]="label" [actions]="actions" (rowActivate)="opened.push($event.ref)">
        <ng-template uiCell="title" let-row><a href="#x" class="cell-link">{{ row.title }}</a></ng-template>
      </ui-table>
    `,
  })
  class Host {
    cols: UiColumn<Req>[] = [{ key: 'ref', header: 'Reference' }, { key: 'title', header: 'Title' }];
    rows = rows;
    activatable = true;
    label = (r: Req) => `Open ${r.ref}`;
    actions: UiRowAction<Req>[] = [{ label: 'Remove', run: (r) => this.removed.push(r.ref) }];
    opened: string[] = [];
    removed: string[] = [];
  }

  function render(activatable = true) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.activatable = activatable;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { host: fixture.componentInstance, el, row: (i: number) => el.querySelectorAll('tbody tr')[i] as HTMLTableRowElement };
  }

  it('puts a real, named button in the first cell; it activates its row (keyboard: a native button)', () => {
    const { host, row } = render();
    const open = row(1).querySelector('td:first-child button.row-open') as HTMLButtonElement;
    expect(open).not.toBeNull();
    expect(open.type).toBe('button');
    expect(open.getAttribute('aria-label')).toBe('Open HR-2');
    expect(open.textContent?.trim()).toBe('HR-2');
    open.click();
    expect(host.opened).toEqual(['HR-2']);
  });

  it('a click anywhere else in the row activates it, but not on a row action, a link in a cell, or while selecting text', () => {
    const { host, row } = render();
    (row(0).querySelectorAll('td')[1] as HTMLElement).click();
    expect(host.opened).toEqual(['HR-1']);
    (row(0).querySelector('.act') as HTMLButtonElement).click();
    expect(host.removed).toEqual(['HR-1']);
    (row(0).querySelector('.cell-link') as HTMLAnchorElement).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    const spy = vi.spyOn(globalThis, 'getSelection').mockReturnValue({ toString: () => 'Clerk' } as Selection);
    (row(1).querySelectorAll('td')[1] as HTMLElement).click();
    spy.mockRestore();
    expect(host.opened).toEqual(['HR-1']);
  });

  it('without activatable: no row button and row clicks do nothing', () => {
    const { host, el, row } = render(false);
    expect(el.querySelector('.row-open')).toBeNull();
    expect(row(0).querySelector('td')?.textContent?.trim()).toBe('HR-1');
    (row(0).querySelectorAll('td')[1] as HTMLElement).click();
    expect(host.opened).toEqual([]);
  });

  it('shows activatable rows as clickable and the row button with a focus ring', () => {
    const styles = ((UiTable as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles).join('\n').replace(/\[_ngcontent-%COMP%\]/g, '').replace(/\s+/g, ' ');
    expect(styles).toMatch(/tr\.activatable \{[^}]*cursor: pointer/);
    expect(styles).toMatch(/\.row-open:focus-visible \{[^}]*box-shadow: var\(--ui-focus-ring\)/);
  });
});

describe('UiTable wider than its box', () => {
  it('says under the table that more columns are sideways, and nothing while it fits', async () => {
    await TestBed.configureTestingModule({ imports: [UiTable] }).compileComponents();
    const fixture = TestBed.createComponent(UiTable);
    fixture.componentRef.setInput('columns', [{ key: 'name', header: 'Guest' }]);
    fixture.componentRef.setInput('data', [{ name: 'Ali' }]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const scroll = el.querySelector('.scroll') as HTMLElement;
    let wide = 200;
    Object.defineProperty(scroll, 'clientWidth', { get: () => 200 });
    Object.defineProperty(scroll, 'scrollWidth', { get: () => wide });
    scroll.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(el.querySelector('.scroll-hint')).toBeNull();
    wide = 600;
    scroll.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(el.querySelector('.scroll-hint')?.textContent?.trim()).toBe('Scroll sideways for more columns');
  });
});
