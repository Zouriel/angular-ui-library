import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { UiNumberInput } from './number-input';

@Component({
  imports: [FormsModule, UiNumberInput],
  template: `<ui-number-input [min]="4" [max]="400" [ngModel]="value()" (ngModelChange)="changes.push($event); value.set($event)" />
             <ui-number-input class="dec" [min]="0.2" [max]="5" [precision]="2" [ngModel]="dec()" (ngModelChange)="dec.set($event)" />`,
})
class Host {
  value = signal<number | null>(22);
  dec = signal<number | null>(1);
  changes: (number | null)[] = [];
}

/** Typing a number must end in that number — not in whatever each keystroke was clamped to. */
describe('UiNumberInput typing', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    // ngModel writes its first value a tick after the first render; let that and the display settle.
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
    const inputs = fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    const type = async (el: HTMLInputElement, text: string) => {
      el.focus();
      el.value = '';
      for (const ch of text) {
        el.value += ch;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        fixture.detectChanges();
        await fixture.whenStable();
      }
    };
    const leave = async (el: HTMLInputElement) => {
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.blur();
      el.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      await fixture.whenStable();
    };
    return { fixture, inputs, type, leave };
  }

  it('types a value whose first digit is below the minimum', async () => {
    const { fixture, inputs, type, leave } = await setup();
    await type(inputs[0], '18');
    expect(inputs[0].value).toBe('18');
    await leave(inputs[0]);
    expect(fixture.componentInstance.value()).toBe(18);
    expect(inputs[0].value).toBe('18');
  });

  it('types a decimal below its minimum on the way', async () => {
    const { fixture, inputs, type, leave } = await setup();
    // The test DOM empties a number field holding "0." (browsers differ), so the last step is set whole.
    await type(inputs[1], '0');
    inputs[1].value = '0.8';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await leave(inputs[1]);
    expect(fixture.componentInstance.dec()).toBe(0.8);
  });

  it('clamps what is left out of range when the field is left', async () => {
    const { fixture, inputs, type, leave } = await setup();
    await type(inputs[0], '1000');
    await leave(inputs[0]);
    expect(fixture.componentInstance.value()).toBe(400);
    expect(inputs[0].value).toBe('400');
  });

  it('leaving an untouched field reports no change', async () => {
    const { fixture, inputs, leave } = await setup();
    inputs[0].focus();
    await leave(inputs[0]);
    expect(fixture.componentInstance.changes).toEqual([]);
  });
});

@Component({
  imports: [FormsModule, UiNumberInput],
  template: `<div [dir]="dir()"><ui-number-input appearance="stepper" label="Adults" [min]="1" [max]="12" [ngModel]="adults()" (ngModelChange)="changes.push($event); adults.set($event)" /></div>`,
})
class StepperHost {
  dir = signal<'ltr' | 'rtl'>('ltr');
  adults = signal<number | null>(2);
  changes: (number | null)[] = [];
}

describe('UiNumberInput stepper appearance', () => {
  async function setup() {
    const fixture = TestBed.createComponent(StepperHost);
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
    const el = fixture.nativeElement as HTMLElement;
    const field = el.querySelector('input') as HTMLInputElement;
    const dec = el.querySelector('button.step.dec') as HTMLButtonElement;
    const inc = el.querySelector('button.step.inc') as HTMLButtonElement;
    const settle = async () => { fixture.detectChanges(); await fixture.whenStable(); };
    const key = async (k: string) => { field.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await settle(); };
    return { fixture, el, field, dec, inc, settle, key };
  }

  it('draws − value + in that order, with labelled buttons and no up/down steppers or drag label', async () => {
    const { el, field, dec, inc } = await setup();
    const row = [...el.querySelector('.wrap')!.children].map((c) => (c.tagName === 'INPUT' ? 'value' : c.classList.contains('dec') ? '−' : c.classList.contains('inc') ? '+' : c.className));
    expect(row).toEqual(['−', 'value', '+']);
    expect(dec.getAttribute('aria-label')).toBe('Decrease Adults');
    expect(inc.getAttribute('aria-label')).toBe('Increase Adults');
    expect(field.getAttribute('aria-label')).toBe('Adults');
    expect(el.querySelector('.steppers')).toBeNull();
    expect(el.querySelector('.scrub')).toBeNull();
    expect(field.value).toBe('2');
  });

  it('steps with the buttons and switches each off at its bound', async () => {
    const { fixture, field, dec, inc, settle } = await setup();
    inc.click();
    await settle();
    expect(fixture.componentInstance.adults()).toBe(3);
    dec.click();
    await settle();
    dec.click();
    await settle();
    expect(fixture.componentInstance.adults()).toBe(1);
    expect(field.value).toBe('1');
    expect(dec.disabled).toBe(true);
    expect(inc.disabled).toBe(false);
    fixture.componentInstance.adults.set(12);
    await settle();
    await settle();
    expect(inc.disabled).toBe(true);
    expect(dec.disabled).toBe(false);
  });

  it('keeps the spin button keys: arrows step, Page keys step by ten, Home and End go to the bounds, all clamped', async () => {
    const { fixture, key } = await setup();
    await key('ArrowUp');
    expect(fixture.componentInstance.adults()).toBe(3);
    await key('ArrowDown');
    expect(fixture.componentInstance.adults()).toBe(2);
    await key('PageUp');
    expect(fixture.componentInstance.adults()).toBe(12);
    await key('Home');
    expect(fixture.componentInstance.adults()).toBe(1);
    await key('End');
    expect(fixture.componentInstance.adults()).toBe(12);
    await key('PageDown');
    expect(fixture.componentInstance.adults()).toBe(2);
    expect(fixture.componentInstance.changes).toEqual([3, 2, 12, 1, 12, 2]);
  });

  it('mirrors in right-to-left pages by order alone (− first in the DOM, so at the start), and the default stays a field', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.dir.set('rtl');
    fixture.detectChanges();
    expect(el.querySelector('.wrap')!.firstElementChild!.classList.contains('dec')).toBe(true);
    const css = ((UiNumberInput as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    // Logical borders and corners only, so nothing points the wrong way in RTL.
    expect(css).toMatch(/\.step\.dec[^{]*\{[^}]*border-inline-end/);
    expect(css).not.toMatch(/\.step[^{]*\{[^}]*(border-left|border-right|margin-left|margin-right)/);
    const plain = TestBed.createComponent(Host);
    plain.detectChanges();
    expect((plain.nativeElement as HTMLElement).querySelector('.step')).toBeNull();
    expect((plain.nativeElement as HTMLElement).querySelector('.steppers')).not.toBeNull();
  });
});
