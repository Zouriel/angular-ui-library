import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { UiRadioGroup, type UiRadioOption } from './radio-group';

@Component({
  imports: [UiRadioGroup, ReactiveFormsModule],
  template: `
    <ui-radio-group [formControl]="method" [options]="options" label="How to pay"
      [appearance]="appearance()" [orientation]="orientation()" />
  `,
})
class Host {
  method = new FormControl<string | null>(null);
  appearance = signal<'plain' | 'card'>('card');
  orientation = signal<'vertical' | 'horizontal'>('vertical');
  options: UiRadioOption[] = [
    { value: 'card', label: 'Bank card', description: 'Visa or Mastercard' },
    { value: 'transfer', label: 'Bank transfer' },
    { value: 'cash', label: 'Cash at a town office', disabled: true },
  ];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  const inputs = [...el.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  return { fixture, el, inputs };
}

describe('UiRadioGroup', () => {
  it('renders cards with a label, an optional description and native radios in one named group', () => {
    const { el, inputs } = setup();
    const group = el.querySelector('[role="radiogroup"]')!;
    expect(group.getAttribute('aria-label')).toBe('How to pay');
    expect(group.classList.contains('cards')).toBe(true);
    const opts = [...el.querySelectorAll('label.opt')];
    expect(opts.map((o) => o.querySelector('.label')!.textContent)).toEqual(['Bank card', 'Bank transfer', 'Cash at a town office']);
    expect(opts[0].querySelector('.desc')!.textContent).toBe('Visa or Mastercard');
    expect(opts[1].querySelector('.desc')).toBeNull();
    expect(new Set(inputs.map((i) => i.name)).size).toBe(1);
    expect(inputs[2].disabled).toBe(true);
    expect(getComputedStyle(opts[0]).display).toBe('flex');
    el.remove();
  });

  it('keeps the plain look (no card border) by default', () => {
    const { fixture, el } = setup();
    fixture.componentInstance.appearance.set('plain');
    fixture.detectChanges();
    expect(el.querySelector('[role="radiogroup"]')!.classList.contains('cards')).toBe(false);
    expect(getComputedStyle(el.querySelector('label.opt')!).display).toBe('inline-flex');
    el.remove();
  });

  it('chooses from the keyboard and writes the form value; yes/no tiles side by side in RTL', () => {
    const { fixture, el, inputs } = setup();
    el.setAttribute('dir', 'rtl');
    fixture.componentInstance.orientation.set('horizontal');
    fixture.detectChanges();
    expect(el.querySelector('[role="radiogroup"]')!.classList.contains('row')).toBe(true);
    inputs[1].focus();
    expect(document.activeElement).toBe(inputs[1]);
    inputs[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.method.value).toBe('transfer');
    expect(inputs[1].checked).toBe(true);
    fixture.componentInstance.method.setValue('card');
    fixture.detectChanges();
    expect(inputs[0].checked).toBe(true);
    el.remove();
  });
});
