import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiAssistanceBar } from './assistance-bar';

@Component({
  imports: [UiAssistanceBar],
  template: `
    <ui-assistance-bar [position]="position()" [revealAfterScroll]="reveal()" [controls]="['help']">
      <p assistance-notice id="notice">High tide warning</p>
    </ui-assistance-bar>
  `,
})
class Host {
  position = signal<'top' | 'bottom'>('bottom');
  reveal = signal<number | null>(24);
}

function scrollTo(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  window.dispatchEvent(new Event('scroll'));
}

function setup(init?: (h: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  init?.(fixture.componentInstance);
  fixture.detectChanges();
  TestBed.tick();
  fixture.detectChanges();
  const bar = () => fixture.nativeElement.querySelector('ui-assistance-bar') as HTMLElement;
  return { fixture, bar };
}

const styles = () =>
  ((UiAssistanceBar as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\s+/g, ' ');

describe('UiAssistanceBar revealAfterScroll and notice', () => {
  afterEach(() => {
    scrollTo(0);
    document.body.style.paddingBottom = '';
    document.documentElement.style.scrollPaddingBottom = '';
  });

  it('puts the projected notice above the buttons, inside the bar', () => {
    const { bar } = setup((h) => h.reveal.set(null));
    const notice = bar().querySelector('.notice #notice');
    expect(notice).not.toBeNull();
    expect(notice!.compareDocumentPosition(bar().querySelector('[role="toolbar"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('stays hidden from everyone until the page scrolls past the threshold, and hides again at the top', () => {
    scrollTo(0);
    const { fixture, bar } = setup();
    expect(bar().classList.contains('concealed')).toBe(true);
    expect(bar().getAttribute('aria-hidden')).toBe('true');
    expect(document.documentElement.style.getPropertyValue('--ui-assistance-bar-reveals')).toBe('1');
    expect(styles()).toContain('transform: translateY(100%); visibility: hidden;');

    scrollTo(10);
    fixture.detectChanges();
    expect(bar().classList.contains('concealed')).toBe(true);

    scrollTo(60);
    fixture.detectChanges();
    expect(bar().classList.contains('concealed')).toBe(false);
    expect(bar().getAttribute('aria-hidden')).toBeNull();

    scrollTo(0);
    fixture.detectChanges();
    expect(bar().classList.contains('concealed')).toBe(true);
  });

  it('without revealAfterScroll, or in the page flow, it always shows and sets no reveal flag', () => {
    const always = setup((h) => h.reveal.set(null));
    expect(always.bar().classList.contains('concealed')).toBe(false);
    expect(document.documentElement.style.getPropertyValue('--ui-assistance-bar-reveals')).toBe('');
    TestBed.resetTestingModule();
    const top = setup((h) => h.position.set('top'));
    expect(top.bar().classList.contains('concealed')).toBe(false);
  });

  it('clears the reveal flag when the bar goes away', () => {
    const { fixture } = setup();
    expect(document.documentElement.style.getPropertyValue('--ui-assistance-bar-reveals')).toBe('1');
    fixture.destroy();
    expect(document.documentElement.style.getPropertyValue('--ui-assistance-bar-reveals')).toBe('');
  });
});

describe('UiAssistanceBar height while waiting for scrolling', () => {
  afterEach(() => scrollTo(0));

  it('takes no room (--ui-assistance-bar-height 0px) while hidden, and its height once shown', () => {
    scrollTo(0);
    const measure = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ height: 120, top: 700, bottom: 820 } as DOMRect);
    const { fixture } = setup();
    const height = () => document.documentElement.style.getPropertyValue('--ui-assistance-bar-height');
    expect(height()).toBe('0px');
    scrollTo(60);
    fixture.detectChanges();
    TestBed.tick();
    expect(height()).toBe('120px');
    scrollTo(0);
    fixture.detectChanges();
    TestBed.tick();
    expect(height()).toBe('0px');
    measure.mockRestore();
  });
});
