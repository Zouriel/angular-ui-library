import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiFigure, UiFigureRow, figureParts } from './figure-row';

@Component({
  imports: [UiFigure, UiFigureRow],
  template: `<ui-figure-row label="At a glance"><ui-figure [value]="value()" label="Airport" [countUp]="countUp()" [countDuration]="1000" /></ui-figure-row>`,
})
class Host {
  value = signal<string | number>('US$29.7m');
  countUp = signal(true);
}

let reduced = false;
let observers: { callback: IntersectionObserverCallback; disconnected: boolean }[] = [];
let frames: FrameRequestCallback[] = [];

beforeEach(() => {
  reduced = false;
  observers = [];
  frames = [];
  vi.stubGlobal('IntersectionObserver', class {
    record: { callback: IntersectionObserverCallback; disconnected: boolean };
    constructor(callback: IntersectionObserverCallback) { this.record = { callback, disconnected: false }; observers.push(this.record); }
    observe() {}
    disconnect() { this.record.disconnected = true; }
  });
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduced-motion'), media: query }));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  TestBed.tick();
  f.detectChanges();
  frames = []; // Angular's own render scheduling also asks for frames; only the count's are of interest.
  return { f, el: f.nativeElement as HTMLElement, shown: () => (f.nativeElement as HTMLElement).querySelector('.value bdi')!.textContent };
}

/** Scrolls the figure into view, then runs the animation frame at `ms` after the start. */
function frameAt(f: { detectChanges(): void }, ms: number) {
  for (const callback of frames.splice(0)) callback(ms);
  f.detectChanges();
}

describe('figureParts', () => {
  it('keeps the text around the number and its decimals and commas', () => {
    expect(figureParts('US$29.7m')!.at(0.5)).toBe('US$14.9m');
    expect(figureParts('1,200 homes')!.at(1)).toBe('1,200 homes');
    expect(figureParts('190 ha')!.at(0)).toBe('0 ha');
    expect(figureParts('2nd')!.at(1)).toBe('2nd');
    expect(figureParts(89)!.at(0.5)).toBe('45');
    expect(figureParts('—')).toBeNull();
  });
});

describe('ui-figure countUp', () => {
  it('shows zero until the figure scrolls into view, then counts up to the value; screen readers get the final value', () => {
    const { f, el, shown } = setup();
    expect(shown()).toBe('US$0.0m');
    expect(el.querySelector('.value bdi')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('.value .sr-only')!.textContent).toBe('US$29.7m');
    expect(frames.length).toBe(0);

    observers[0].callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(observers[0].disconnected).toBe(true);
    frameAt(f, 0);
    expect(shown()).toBe('US$0.0m');
    frameAt(f, 500);
    const halfway = Number(shown()!.replace(/[^\d.]/g, ''));
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(29.7);
    frameAt(f, 1000);
    expect(shown()).toBe('US$29.7m');
    frameAt(f, 2000);
    expect(shown()).toBe('US$29.7m');
  });

  it('does not count while out of view', () => {
    const { shown } = setup();
    observers[0].callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(frames.length).toBe(0);
    expect(shown()).toBe('US$0.0m');
  });

  it('with reduced motion the value shows at once and nothing is observed', () => {
    reduced = true;
    const { shown } = setup();
    expect(shown()).toBe('US$29.7m');
    expect(observers.length).toBe(0);
  });

  it('a value with no number shows as it is', () => {
    const { shown } = setup((h) => h.value.set('—'));
    expect(shown()).toBe('—');
    expect(observers.length).toBe(0);
  });

  it('without countUp: the plain value, no observer and no screen-reader copy', () => {
    const { el, shown } = setup((h) => h.countUp.set(false));
    expect(shown()).toBe('US$29.7m');
    expect(el.querySelector('.sr-only')).toBeNull();
    expect(observers.length).toBe(0);
  });

  it('is torn down safely where the page has no animation frames (other specs, old browsers)', () => {
    const { f } = setup();
    vi.stubGlobal('cancelAnimationFrame', undefined);
    expect(() => f.destroy()).not.toThrow();
  });
});
