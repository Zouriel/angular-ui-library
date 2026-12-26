import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiDescriptionList, type UiDescriptionItem } from './description-list';

@Component({
  imports: [UiDescriptionList],
  template: `<ui-description-list
    [items]="items()"
    [ruled]="true"
    (action)="changed.set($event.term)"
  />`,
})
class Host {
  changed = signal('');
  items = signal<UiDescriptionItem[]>([
    { term: 'Plot number', detail: 'HDH-0412', ltr: true, action: {} },
    {
      term: 'Amount',
      detail: 'MVR 1,578',
      ltr: true,
      action: { label: 'Edit', href: '/pay/land-rent?step=1' },
    },
    { term: 'Holder', detail: 'A. Ahmed' },
  ]);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  return { fixture, el };
}

describe('UiDescriptionList actions', () => {
  it('adds a Change action per row, named with its term, as a button or a link', () => {
    const { el } = setup();
    const pairs = [...el.querySelectorAll('.pair')];
    const button = pairs[0].querySelector('.act button')!;
    expect(button.getAttribute('type')).toBe('button');
    expect(button.textContent!.replace(/\s+/g, ' ').trim()).toBe('Change Plot number');
    expect(button.querySelector('.sr-only')!.textContent!.trim()).toBe('Plot number');
    const link = pairs[1].querySelector('.act a')!;
    expect(link.getAttribute('href')).toBe('/pay/land-rent?step=1');
    expect(link.textContent!.replace(/\s+/g, ' ').trim()).toBe('Edit Amount');
    expect(pairs[2].querySelector('.act')).toBeNull();
    expect(el.querySelector('dl')!.classList.contains('ruled')).toBe(true);
    el.remove();
  });

  it('draws a total row in bold with a heavier rule above; other rows stay as they were', () => {
    const { fixture, el } = setup();
    fixture.componentInstance.items.set([
      { term: 'Base fee', detail: 'MVR 750.00', ltr: true },
      { term: 'Total', detail: 'MVR 1,578.00', ltr: true, total: true },
    ]);
    fixture.detectChanges();
    const [base, total] = [...el.querySelectorAll('.pair')] as HTMLElement[];
    expect(base.classList.contains('total')).toBe(false);
    expect(total.classList.contains('total')).toBe(true);
    expect(getComputedStyle(total.querySelector('dt')!).fontWeight).toBe('700');
    expect(getComputedStyle(base.querySelector('dt')!).fontWeight).not.toBe('700');
    const css = ((UiDescriptionList as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join(' ')
      .replace(/\s+/g, ' ');
    expect(css).toMatch(
      /\.pair\.total[^{]*\{ border-block-start: 2px solid var\(--ui-color-text\);/,
    );
    el.remove();
  });

  it('isolates LTR details only when asked', () => {
    const { el } = setup();
    const details = [...el.querySelectorAll('dd:not(.act)')];
    expect(details[0].getAttribute('dir')).toBe('ltr');
    expect(details[2].hasAttribute('dir')).toBe(false);
    el.remove();
  });

  it('emits the item when its button is pressed from the keyboard (RTL too)', () => {
    const { fixture, el } = setup();
    el.setAttribute('dir', 'rtl');
    const button = el.querySelector<HTMLButtonElement>('.act button')!;
    button.focus();
    expect(document.activeElement).toBe(button);
    button.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.changed()).toBe('Plot number');
    el.remove();
  });
});

@Component({
  imports: [UiDescriptionList],
  template: `<ui-description-list [items]="items" [detailAlign]="align()" />`,
})
class AlignHost {
  align = signal<'start' | 'end'>('end');
  items: UiDescriptionItem[] = [
    { term: 'Base fee', detail: 'MVR 750.00', ltr: true },
    { term: 'Floor area', detail: 'MVR 828.00', ltr: true },
  ];
}

describe('UiDescriptionList detailAlign', () => {
  it('puts each detail at the end of its row with "end", and next to the term by default', () => {
    const fixture = TestBed.createComponent(AlignHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const dt = el.querySelector('dt') as HTMLElement;
    expect(el.querySelector('dl')!.classList.contains('end')).toBe(true);
    // The term grows (not text-align on the detail), so a dir="ltr" amount still ends the row in RTL.
    expect(getComputedStyle(dt).flexGrow).toBe('1');
    expect(getComputedStyle(el.querySelector('dd')!).textAlign).not.toBe('end');
    // A left-to-right amount at the end keeps one line on a phone; the term wraps instead.
    expect(getComputedStyle(el.querySelector('dd')!).whiteSpace).toBe('nowrap');
    expect(getComputedStyle(el.querySelector('dd')!).flexShrink).toBe('0');
    fixture.componentInstance.align.set('start');
    fixture.detectChanges();
    expect(el.querySelector('dl')!.classList.contains('end')).toBe(false);
    expect(getComputedStyle(dt).flexGrow).toBe('0');
    el.remove();
  });
});

@Component({
  imports: [UiDescriptionList],
  template: `<ui-description-list [items]="items" [layout]="layout()" />`,
})
class StackedHost {
  layout = signal<'stacked' | 'row'>('stacked');
  items: UiDescriptionItem[] = [
    { term: 'Assigned to', detail: 'Planning' },
    { term: 'Fee paid', detail: 'MVR 750.00', ltr: true },
  ];
}

describe('UiDescriptionList stacked', () => {
  it('sets the stacked groups a step apart and keeps an LTR value at the start of the line (RTL too)', () => {
    const fixture = TestBed.createComponent(StackedHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const dl = el.querySelector('dl') as HTMLElement;
    const amount = el.querySelector('dd.ltr') as HTMLElement;
    expect(getComputedStyle(dl).gap).toBe('var(--ui-space-4)');
    // align-self, not text-align: a dir="ltr" block would otherwise start at the left of a Dhivehi card.
    expect(getComputedStyle(amount).alignSelf).toBe('flex-start');
    fixture.componentInstance.layout.set('row');
    fixture.detectChanges();
    expect(getComputedStyle(dl).gap).toBe('var(--ui-space-2)');
    expect(getComputedStyle(amount).alignSelf).not.toBe('flex-start');
    el.remove();
  });
});
