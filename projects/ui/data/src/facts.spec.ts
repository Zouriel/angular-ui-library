import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import Clock02Icon from '@hugeicons/core-free-icons/Clock02Icon';
import { describe, expect, it } from 'vitest';
import { UiFacts, type UiFact } from './facts';

@Component({
  imports: [UiFacts],
  template: `<ui-facts [items]="items()" [columns]="columns()" />`,
})
class FactsHost {
  items = signal<UiFact[]>([
    { label: 'Processing time', value: '5 working days', icon: Clock02Icon },
    { label: 'Fee', value: '$45', ltr: true },
    { label: 'Office', value: 'Harbourside Town Hall' },
  ]);
  columns = signal<2 | 4>(4);
}

@Component({
  imports: [UiFacts],
  template: `<ui-facts [items]="items" />`,
})
class DefaultColumnsHost {
  items: UiFact[] = [{ label: 'Office', value: 'Harbourside Town Hall' }];
}

describe('UiFacts', () => {
  it('renders a dl of div.fact groups with dt, dd.value, optional trailing dd.icon, and ltr', () => {
    const f = TestBed.createComponent(FactsHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const dl = el.querySelector('dl.facts')!;
    expect(dl).not.toBeNull();

    const facts = Array.from(dl.children) as HTMLElement[];
    expect(facts.length).toBe(3);
    for (const fact of facts) {
      expect(fact.tagName).toBe('DIV');
      expect(fact.classList.contains('fact')).toBe(true);
    }

    const firstChildren = Array.from(facts[0].children);
    expect(firstChildren.map((c) => c.tagName)).toEqual(['DT', 'DD', 'DD']);
    expect(firstChildren[1].className).toContain('value');
    expect(firstChildren[2].className).toContain('icon');
    expect(facts[0].classList.contains('has-icon')).toBe(true);
    expect(firstChildren[0].textContent?.trim()).toBe('Processing time');
    expect(firstChildren[1].textContent?.trim()).toBe('5 working days');
    expect(firstChildren[2].getAttribute('aria-hidden')).toBe('true');
    expect(firstChildren[2].querySelector('hugeicons-icon')).not.toBeNull();

    const secondChildren = Array.from(facts[1].children);
    expect(secondChildren.map((c) => c.tagName)).toEqual(['DT', 'DD']);
    expect(secondChildren[1].className).toContain('value');
    expect(facts[1].classList.contains('has-icon')).toBe(false);
    expect(facts[1].querySelector('dd.icon')).toBeNull();
    expect(secondChildren[0].textContent?.trim()).toBe('Fee');
    expect(secondChildren[1].textContent?.trim()).toBe('$45');
    expect(secondChildren[1].getAttribute('dir')).toBe('ltr');

    const thirdChildren = Array.from(facts[2].children);
    expect(thirdChildren.map((c) => c.tagName)).toEqual(['DT', 'DD']);
    expect(thirdChildren[1].hasAttribute('dir')).toBe(false);
  });

  it('defaults to 4 columns and updates data-columns and --facts-cols', () => {
    const defaultFixture = TestBed.createComponent(DefaultColumnsHost);
    defaultFixture.detectChanges();
    const defaultDl = defaultFixture.nativeElement.querySelector('dl.facts') as HTMLElement;
    expect(defaultDl.getAttribute('data-columns')).toBe('4');
    expect(defaultDl.style.getPropertyValue('--facts-cols')).toBe('4');

    const f = TestBed.createComponent(FactsHost);
    f.detectChanges();
    const dl = f.nativeElement.querySelector('dl.facts') as HTMLElement;
    expect(dl.getAttribute('data-columns')).toBe('4');
    expect(dl.style.getPropertyValue('--facts-cols')).toBe('4');

    f.componentInstance.columns.set(2);
    f.detectChanges();
    expect(dl.getAttribute('data-columns')).toBe('2');
    expect(dl.style.getPropertyValue('--facts-cols')).toBe('2');
  });
});
