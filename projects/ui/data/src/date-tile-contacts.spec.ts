import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { UiStringsService, uiStringsDv } from '@zouriel/ui';
import { UiDateTile } from './date-tile';
import { UiContactList, type UiContactItem } from './contact-list';

@Component({
  imports: [UiDateTile, UiContactList],
  template: `
    <ui-date-tile id="plain" [date]="date()" />
    <ui-date-tile id="named" date="2026-12-20T18:00:00" label="20 December 2026" />
    <ui-contact-list heading="In an emergency" [items]="numbers" />
  `,
})
class Host {
  date = signal('2026-12-20');
  numbers: UiContactItem[] = [
    { label: 'Ambulance', value: '102' },
    { label: 'Council', value: '+960 688 5000' },
    { label: 'Coast guard', value: '191', href: 'tel:191' },
  ];
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-date-tile', () => {
  afterEach(() => TestBed.inject(UiStringsService).set({}));

  it('shows the short month over the day; decorative without a label, an image with one', () => {
    const { f, el } = setup();
    const plain = el.querySelector('#plain')!;
    expect(plain.querySelector('.month')!.textContent).toBe('Dec');
    expect(plain.querySelector('.day')!.textContent).toBe('20');
    expect(plain.getAttribute('aria-hidden')).toBe('true');
    const named = el.querySelector('#named')!;
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-label')).toBe('20 December 2026');
    expect(named.hasAttribute('aria-hidden')).toBe(false);
    expect(named.querySelector('.day')!.textContent).toBe('20');
    f.componentInstance.date.set('2027-01-05');
    f.detectChanges();
    expect(plain.querySelector('.month')!.textContent).toBe('Jan');
    expect(plain.querySelector('.day')!.textContent).toBe('5');
  });

  it('names the month in Dhivehi from the library strings', () => {
    TestBed.inject(UiStringsService).set(uiStringsDv);
    const { el } = setup();
    expect(el.querySelector('#plain .month')!.textContent).toBe('ޑިސެމްބަރު');
  });
});

describe('ui-contact-list', () => {
  it('lists each name with its number as a left-to-right tel: link, under a heading that names the list', () => {
    const { el } = setup();
    const list = el.querySelector('ui-contact-list ul')!;
    const heading = el.querySelector('ui-contact-list h3')!;
    expect(heading.textContent).toBe('In an emergency');
    expect(list.getAttribute('aria-labelledby')).toBe(heading.id);
    const rows = [...list.querySelectorAll('li')].map((li) => {
      const a = li.querySelector('a')!;
      return [
        li.querySelector('.label')!.textContent,
        a.textContent,
        a.getAttribute('href'),
        a.getAttribute('dir'),
      ];
    });
    expect(rows).toEqual([
      ['Ambulance', '102', 'tel:102', 'ltr'],
      ['Council', '+960 688 5000', 'tel:+9606885000', 'ltr'],
      ['Coast guard', '191', 'tel:191', 'ltr'],
    ]);
  });
});
