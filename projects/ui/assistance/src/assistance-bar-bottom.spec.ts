import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiAssistanceBar } from './assistance-bar';

@Component({
  imports: [UiAssistanceBar],
  template: `
    <main id="main" tabindex="-1"><input id="last" /></main>
    @if (shown()) {
      <ui-assistance-bar [position]="position()" [controls]="['textSize', 'help']" />
    }
  `,
})
class Host {
  position = signal<'top' | 'bottom'>('bottom');
  shown = signal(true);
}

function setup(barHeight = 48) {
  // jsdom lays nothing out: give the pinned bar a height and a top edge 48px above a 800px window.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.tagName === 'UI-ASSISTANCE-BAR') return { top: 800 - barHeight, bottom: 800, height: barHeight } as DOMRect;
    if (this.id === 'last') return { top: 780, bottom: 820, height: 40 } as DOMRect;
    if (this.id === 'main') return { top: 126, bottom: 966, height: 840 } as DOMRect;
    return { top: 0, bottom: 0, height: 0 } as DOMRect;
  });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  TestBed.tick();
  return { fixture, el, bar: () => el.querySelector('ui-assistance-bar') as HTMLElement | null };
}

describe('UiAssistanceBar position="bottom"', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.paddingBottom = '';
    document.documentElement.style.scrollPaddingBottom = '';
  });

  it('is pinned to the bottom and reserves its height as page and scroll padding', () => {
    const { el, bar } = setup();
    expect(bar()!.getAttribute('data-position')).toBe('bottom');
    expect(getComputedStyle(bar()!).position).toBe('fixed');
    expect(document.body.style.paddingBottom).toBe('48px');
    expect(document.documentElement.style.scrollPaddingBottom).toBe('48px');
    // The chat launcher reads it to sit above the bar.
    expect(document.documentElement.style.getPropertyValue('--ui-assistance-bar-height')).toBe('48px');
    el.remove();
  });

  it('gives the padding back when it moves to the top or goes away', () => {
    const { fixture, el } = setup();
    fixture.componentInstance.position.set('top');
    fixture.detectChanges();
    TestBed.tick();
    expect(document.body.style.paddingBottom).toBe('');
    expect(document.documentElement.style.getPropertyValue('--ui-assistance-bar-height')).toBe('');
    fixture.componentInstance.position.set('bottom');
    fixture.detectChanges();
    TestBed.tick();
    expect(document.body.style.paddingBottom).toBe('48px');
    fixture.componentInstance.shown.set(false);
    fixture.detectChanges();
    expect(document.body.style.paddingBottom).toBe('');
    expect(document.documentElement.style.scrollPaddingBottom).toBe('');
    el.remove();
  });

  it('scrolls a focused field out from under the bar (RTL too), and leaves the top bar alone', () => {
    const scrollBy = vi.fn();
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
    const { fixture, el } = setup();
    el.setAttribute('dir', 'rtl');
    (el.querySelector('#last') as HTMLInputElement).focus();
    expect(scrollBy).toHaveBeenCalledWith({ top: 820 - 752 + 8 });
    scrollBy.mockClear();
    fixture.componentInstance.position.set('top');
    fixture.detectChanges();
    TestBed.tick();
    (el.querySelector('#last') as HTMLInputElement).blur();
    (el.querySelector('#last') as HTMLInputElement).focus();
    expect(scrollBy).not.toHaveBeenCalled();
    el.remove();
  });

  it('does not scroll for a focused region whose top is already in view (a mouse press on main[tabindex=-1])', () => {
    const scrollBy = vi.fn();
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
    const { el } = setup();
    // Scrolling here moved the page between press and release, so the press's click was lost.
    (el.querySelector('#main') as HTMLElement).focus();
    expect(scrollBy).not.toHaveBeenCalled();
    (el.querySelector('#last') as HTMLInputElement).focus();
    expect(scrollBy).toHaveBeenCalledWith({ top: 820 - 752 + 8 });
    el.remove();
  });

  it('does not scroll for focus that comes from a press, which would move the page under the pointer before the click', () => {
    const scrollBy = vi.fn();
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
    const { el } = setup();
    const field = el.querySelector('#last') as HTMLInputElement;
    // The press focuses the field (here one that ends under the bar): no scroll until the press is over.
    document.dispatchEvent(new Event('pointerdown'));
    field.focus();
    expect(scrollBy).not.toHaveBeenCalled();
    document.dispatchEvent(new Event('pointerup'));
    field.blur();
    // The same field reached from the keyboard is still scrolled clear.
    field.focus();
    expect(scrollBy).toHaveBeenCalledWith({ top: 820 - 752 + 8 });
    el.remove();
  });

  it('keeps every control a labelled, focusable button', () => {
    const { el, bar } = setup();
    const buttons = [...bar()!.querySelectorAll<HTMLButtonElement>('button')];
    expect(buttons.length).toBe(2);
    for (const b of buttons) {
      expect(b.querySelector('.ctrl-label')!.textContent!.trim().length).toBeGreaterThan(0);
      b.focus();
      expect(document.activeElement).toBe(b);
    }
    el.remove();
  });
});
