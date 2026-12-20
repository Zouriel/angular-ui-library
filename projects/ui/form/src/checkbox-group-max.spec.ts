import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { UiStringsService, uiStringsDv } from '@zouriel/ui';
import { UiCheckboxGroup, type UiCheckboxOption } from './checkbox-group';

@Component({
  imports: [UiCheckboxGroup, FormsModule],
  template: `<ui-checkbox-group
    label="What matters most?"
    [options]="options"
    [max]="max()"
    [selectAll]="true"
    [(ngModel)]="value"
  />`,
})
class Host {
  options: UiCheckboxOption[] = [
    { label: 'Roads', value: 'roads' },
    { label: 'Schools', value: 'schools' },
    { label: 'Parks', value: 'parks' },
    { label: 'Harbours', value: 'harbours' },
  ];
  max = signal<number | null>(2);
  value: string[] = [];
}

async function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const boxes = () => [...el.querySelectorAll('label.opt:not(.all) input')] as HTMLInputElement[];
  const tick = (i: number) => {
    boxes()[i].click();
    f.detectChanges();
  };
  return { f, el, boxes, tick };
}

describe('ui-checkbox-group max', () => {
  afterEach(() => TestBed.inject(UiStringsService).set({}));

  it('disables the unticked options at the limit, frees them when one is cleared, and says how many are chosen', async () => {
    const { f, el, boxes, tick } = await setup();
    const count = () => el.querySelector('.count')!.textContent;
    expect(count()).toBe('0 of 2 chosen');
    expect(el.querySelector('.count')!.getAttribute('aria-live')).toBe('polite');
    tick(0);
    tick(2);
    expect(f.componentInstance.value).toEqual(['roads', 'parks']);
    expect(count()).toBe('2 of 2 chosen');
    expect(boxes().map((b) => b.disabled)).toEqual([false, true, false, true]);
    tick(0);
    expect(boxes().every((b) => !b.disabled)).toBe(true);
    expect(f.componentInstance.value).toEqual(['parks']);
  });

  it('hides the master row with a limit; without one the master row is back, no count, nothing disabled', async () => {
    const limited = await setup();
    expect(limited.el.querySelector('label.all')).toBeNull();
    const free = await setup((h) => h.max.set(null));
    expect(free.el.querySelector('label.all')).not.toBeNull();
    expect(free.el.querySelector('.count')).toBeNull();
    free.tick(0);
    free.tick(1);
    free.tick(2);
    expect(free.boxes().every((b) => !b.disabled)).toBe(true);
  });

  it('counts in Dhivehi', async () => {
    TestBed.inject(UiStringsService).set(uiStringsDv);
    const { el, tick } = await setup();
    tick(1);
    expect(el.querySelector('.count')!.textContent).toBe('2 ގެ ތެރެއިން 1 ހޮވިފައި');
  });
});
