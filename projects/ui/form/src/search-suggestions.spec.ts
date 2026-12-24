import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { UiStringsService, uiStringsDv } from '@zouriel/ui';
import { UiSearchInput, type UiSearchSuggestion } from './search-input';

@Component({
  imports: [UiSearchInput, FormsModule],
  template: `<ui-search-input label="Search services" [suggestions]="items()" [submit]="submit()" [(ngModel)]="q"
    (suggestionSelect)="picked.set($event)" (search)="searched.set($event)" />`,
})
class Host {
  q = '';
  submit = signal(false);
  items = signal<UiSearchSuggestion[]>([
    { id: 'ref', label: 'Track BCP-2026-0418', description: 'This looks like a reference number', hint: true },
    { id: 'land', label: 'Pay land rent' },
    { id: 'birth', label: 'Register a birth', description: 'Vital records' },
  ]);
  picked = signal<UiSearchSuggestion | null>(null);
  searched = signal<string | null>(null);
}

async function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  const input = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
  const type = (v: string) => {
    input.dispatchEvent(new FocusEvent('focus'));
    input.value = v;
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
  };
  const key = (k: string) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    f.detectChanges();
  };
  return { f, input, type, key };
}

const options = () => [...document.querySelectorAll('[role="option"]')] as HTMLElement[];

describe('ui-search-input suggestions', () => {
  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => (c.innerHTML = ''));
    TestBed.inject(UiStringsService).set({});
  });

  it('is a plain searchbox without suggestions', async () => {
    const { input } = await setup((h) => h.items.set([]));
    expect(input.getAttribute('role')).toBe('searchbox');
    expect(input.getAttribute('aria-expanded')).toBeNull();
  });

  it('becomes a combobox; the list opens once something is typed, with every row and the hint first', async () => {
    const { input, type } = await setup();
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    type('bcp');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    const list = document.querySelector('[role="listbox"]')!;
    expect(input.getAttribute('aria-controls')).toBe(list.id);
    expect(options().map((o) => o.textContent!.trim().split('  ')[0])).toHaveLength(3);
    expect(options()[0].classList.contains('hint')).toBe(true);
    expect(options()[2].textContent).toContain('Vital records');
  });

  it('announces how many suggestions there are, in the app language', async () => {
    const { f, type } = await setup();
    type('b');
    expect((f.nativeElement as HTMLElement).querySelector('[aria-live="polite"]')!.textContent).toBe('3 suggestions');
    TestBed.inject(UiStringsService).set(uiStringsDv);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('[aria-live="polite"]')!.textContent).toContain('3');
  });

  it('keyboard: arrows move the active row (wrapping), Enter picks it', async () => {
    const { f, input, type, key } = await setup();
    type('p');
    key('ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(options()[0].id);
    key('ArrowDown');
    expect(options()[1].getAttribute('aria-selected')).toBe('true');
    key('ArrowUp');
    key('ArrowUp');
    expect(input.getAttribute('aria-activedescendant')).toBe(options()[2].id);
    key('Enter');
    expect(f.componentInstance.picked()!.id).toBe('birth');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('Escape closes the list; Enter with no active row submits the text', async () => {
    const { f, input, type, key } = await setup();
    type('land');
    key('Escape');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    key('Enter');
    expect(f.componentInstance.searched()).toBe('land');
    expect(f.componentInstance.picked()).toBeNull();
  });

  it('a click on a row picks it', async () => {
    const { f, type } = await setup();
    type('pay');
    options()[1].click();
    f.detectChanges();
    expect(f.componentInstance.picked()!.id).toBe('land');
  });

  it('the optional submit button submits the text, labelled in the app language', async () => {
    const { f, type } = await setup((h) => h.submit.set(true));
    type('rent');
    const button = (f.nativeElement as HTMLElement).querySelector('.submit') as HTMLButtonElement;
    expect(button.textContent!.trim()).toBe('Search');
    button.click();
    expect(f.componentInstance.searched()).toBe('rent');
    TestBed.inject(UiStringsService).set(uiStringsDv);
    f.detectChanges();
    expect(button.textContent!.trim()).toBe('ހޯދާ');
  });

  describe('answers that come after a submitted search', () => {
    const later = [{ id: 'p1', label: 'Villingili' }, { id: 'p2', label: 'Vilufushi' }];

    it('open the list when they arrive, by Enter or by the button, and once', async () => {
      const { f, type, key } = await setup((h) => { h.items.set([]); h.submit.set(true); });
      type('vil');
      key('Enter');
      expect(f.componentInstance.searched()).toBe('vil');
      expect(options()).toHaveLength(0);
      f.componentInstance.items.set(later);
      f.detectChanges();
      expect(options().map((o) => o.textContent!.trim())).toEqual(['Villingili', 'Vilufushi']);
      key('ArrowDown');
      key('Enter');
      expect(f.componentInstance.picked()!.id).toBe('p1');
      // Picked: what changes now isn't the answer to a search.
      f.componentInstance.items.set([later[1]]);
      f.detectChanges();
      expect(options()).toHaveLength(0);

      f.componentInstance.items.set([]);
      f.detectChanges();
      const button = (f.nativeElement as HTMLElement).querySelector('.submit') as HTMLButtonElement;
      // Focus is on the button now; the list still opens, with the field focused again.
      const field = (f.nativeElement as HTMLElement).querySelector('input')!;
      field.focus();
      button.focus();
      button.click();
      f.componentInstance.items.set(later);
      f.detectChanges();
      expect(options()).toHaveLength(2);
      expect(document.activeElement).toBe(field);
    });

    it('stay shut when nothing new came, and after Escape or leaving', async () => {
      const { f, input, type, key } = await setup();
      type('land');
      key('Enter');
      f.detectChanges();
      expect(options()).toHaveLength(0);
      key('Escape');
      f.componentInstance.items.set(later);
      f.detectChanges();
      expect(options()).toHaveLength(0);
      key('Enter');
      input.dispatchEvent(new FocusEvent('blur'));
      f.componentInstance.items.set([later[0]]);
      f.detectChanges();
      input.dispatchEvent(new FocusEvent('focus'));
      f.detectChanges();
      expect(options()).toHaveLength(0);
    });
  });
});
