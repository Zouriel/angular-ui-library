import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { provideUiStrings, uiStringsDv } from '@zouriel/ui';
import { UiErrorSummary, type UiErrorSummaryItem } from './error-summary';

@Component({
  imports: [UiErrorSummary],
  template: `
    <ui-error-summary #summary [errors]="errors()" [title]="title()" />
    <label for="plot">Plot number</label><input id="plot" />
    <label for="code">Payment code</label><input id="code" />
  `,
})
class Host {
  readonly summary = viewChild.required<UiErrorSummary>('summary');
  errors = signal<UiErrorSummaryItem[]>([]);
  title = signal('');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  return { fixture, el, host: fixture.componentInstance };
}

describe('UiErrorSummary', () => {
  it('is hidden and empty with no errors', () => {
    const { el } = setup();
    expect(el.querySelector('ui-error-summary')!.hasAttribute('hidden')).toBe(true);
    expect(el.querySelector('[role="alert"]')).toBeNull();
    el.remove();
  });

  it('lists each problem as a link to its field under a counted heading', () => {
    const { fixture, el, host } = setup();
    host.errors.set([
      { field: 'plot', message: 'Enter the plot number' },
      { field: 'code', message: 'Enter the payment code' },
    ]);
    fixture.detectChanges();
    const box = el.querySelector('[role="alert"]')!;
    expect(el.querySelector('ui-error-summary')!.hasAttribute('hidden')).toBe(false);
    expect(box.querySelector('h2')!.textContent).toBe('There are 2 problems');
    expect(box.getAttribute('aria-labelledby')).toBe(box.querySelector('h2')!.id);
    const links = [...box.querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#plot', '#code']);
    host.errors.set([{ field: 'plot', message: 'Enter the plot number' }]);
    fixture.detectChanges();
    expect(box.querySelector('h2')!.textContent).toBe('There is a problem');
    host.title.set('Check your answers');
    fixture.detectChanges();
    expect(box.querySelector('h2')!.textContent).toBe('Check your answers');
    el.remove();
  });

  it('takes focus on focus() and a link click focuses its field (keyboard and RTL)', () => {
    const { fixture, el, host } = setup();
    el.setAttribute('dir', 'rtl');
    host.errors.set([{ field: 'code', message: 'Enter the payment code' }, { field: 'missing', message: 'No such field' }]);
    fixture.detectChanges();
    host.summary().focus();
    expect(document.activeElement).toBe(el.querySelector('[role="alert"]'));
    const [toCode, toMissing] = [...el.querySelectorAll<HTMLAnchorElement>('[role="alert"] a')];
    toCode.focus();
    expect(document.activeElement).toBe(toCode);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    toCode.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el.querySelector('#code'));
    const missing = new MouseEvent('click', { bubbles: true, cancelable: true });
    toMissing.dispatchEvent(missing);
    expect(missing.defaultPrevented).toBe(false);
    el.remove();
  });

  it('counts in Dhivehi with the Dhivehi strings', () => {
    TestBed.configureTestingModule({ providers: [provideUiStrings(uiStringsDv)] });
    const { fixture, el, host } = setup();
    host.errors.set([{ field: 'plot', message: 'x' }, { field: 'code', message: 'y' }]);
    fixture.detectChanges();
    expect(el.querySelector('h2')!.textContent).toBe('2 މައްސަލަ ހުރެއެވެ');
    el.remove();
  });
});
