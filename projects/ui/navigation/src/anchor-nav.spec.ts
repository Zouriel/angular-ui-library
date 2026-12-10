import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiAnchorNav, type UiAnchorItem } from './anchor-nav';

@Component({
  imports: [UiAnchorNav],
  template: `
    <ui-anchor-nav [items]="items" [appearance]="appearance()" [sticky]="sticky()" stickyTop="64px" label="Sections" />
    <section id="people" style="scroll-margin-top: 120px">People</section>
    <section id="budget">Budget</section>
  `,
})
class Host {
  items: UiAnchorItem[] = [
    { id: 'people', label: 'People' },
    { id: 'budget', label: 'Budget' },
  ];
  appearance = signal<'list' | 'tabs'>('tabs');
  sticky = signal(true);
}

// jsdom has no scrolling; the nav only needs the call to exist.
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  const nav = el.querySelector('ui-anchor-nav') as HTMLElement;
  return { fixture, el, nav, buttons: [...nav.querySelectorAll<HTMLButtonElement>('button.link')] };
}

describe('UiAnchorNav tabs appearance', () => {
  it('renders a named horizontal tab bar that sticks under the header', () => {
    const { el, nav } = setup();
    expect(nav.getAttribute('data-appearance')).toBe('tabs');
    expect(nav.getAttribute('data-sticky')).toBe('true');
    expect(nav.style.top).toBe('64px');
    expect(getComputedStyle(nav).position).toBe('sticky');
    expect(getComputedStyle(nav.querySelector('ul')!).flexDirection).toBe('row');
    expect(nav.querySelector('nav')!.getAttribute('aria-label')).toBe('Sections');
    el.remove();
  });

  it('is not sticky and stays a vertical list by default', () => {
    const { fixture, el, nav } = setup();
    fixture.componentInstance.appearance.set('list');
    fixture.componentInstance.sticky.set(false);
    fixture.detectChanges();
    expect(nav.hasAttribute('data-sticky')).toBe(false);
    expect(nav.style.top).toBe('');
    expect(getComputedStyle(nav).position).not.toBe('sticky');
    expect(getComputedStyle(nav.querySelector('ul')!).flexDirection).toBe('column');
    el.remove();
  });

  it('marks the current section with aria-current after a click, from the keyboard and in RTL', () => {
    const { fixture, el, buttons } = setup();
    el.setAttribute('dir', 'rtl');
    expect(buttons.every((b) => !b.hasAttribute('aria-current'))).toBe(true);
    buttons[1].focus();
    expect(document.activeElement).toBe(buttons[1]);
    buttons[1].click();
    fixture.detectChanges();
    expect(buttons[1].getAttribute('aria-current')).toBe('location');
    expect(buttons[0].hasAttribute('aria-current')).toBe(false);
    el.remove();
  });
});
