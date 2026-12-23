import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiScrollStory, UiStoryStep, uiStoryPosition } from './scroll-story';

/* 0.131.0: ui-scroll-story. */

@Component({
  imports: [UiScrollStory, UiStoryStep],
  template: `<ui-scroll-story [(step)]="step" [visualSide]="side()" (progress)="seen.push($event)">
    <div story-lead><h1>Lead</h1></div>
    <div story-visual class="pic">Visual</div>
    <section uiStoryStep><h2>One</h2></section>
    <section uiStoryStep><h2>Two</h2></section>
  </ui-scroll-story>`,
})
class Host {
  step = signal(0);
  side = signal<'start' | 'end'>('end');
  seen: number[] = [];
}

describe('uiStoryPosition', () => {
  it('is 0 up to the lead, a whole number on each panel, a fraction between, and stops at the last', () => {
    const a = [100, 500, 900];
    expect(uiStoryPosition(a, 0)).toBe(0);
    expect(uiStoryPosition(a, 100)).toBe(0);
    expect(uiStoryPosition(a, 300)).toBe(0.5);
    expect(uiStoryPosition(a, 500)).toBe(1);
    expect(uiStoryPosition(a, 800)).toBe(1.75);
    expect(uiStoryPosition(a, 5000)).toBe(2);
  });
  it('has nowhere to go with the lead alone', () => expect(uiStoryPosition([0], 400)).toBe(0));
});

describe('ui-scroll-story', () => {
  let scrolled = 0;
  let observers: IntersectionObserverCallback[] = [];
  let frames: FrameRequestCallback[] = [];
  const flush = () => frames.splice(0).forEach((cb) => cb(0));
  const H = innerHeight;

  beforeEach(() => {
    scrolled = 0;
    observers = [];
    vi.stubGlobal('IntersectionObserver', class { constructor(cb: IntersectionObserverCallback) { observers.push(cb); } observe() {} disconnect() {} });
    // Queued, not run at once: Angular's own scheduler uses this too.
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
  });
  afterEach(() => vi.unstubAllGlobals());

  /** A one-window lead and two one-window steps, one under the other, beside a one-window visual. */
  async function setup() {
    const f = TestBed.createComponent(Host);
    const root = f.nativeElement as HTMLElement;
    f.detectChanges();
    const host = root.querySelector('ui-scroll-story') as HTMLElement;
    const at = (el: HTMLElement, top: number, height: number) => {
      el.getBoundingClientRect = () => ({ top: top - scrolled, height, bottom: top - scrolled + height, left: 0, right: 0, width: 0, x: 0, y: 0, toJSON: () => ({}) });
    };
    host.style.display = 'grid';
    at(host, 0, 3 * H);
    at(root.querySelector('.visual') as HTMLElement, 0, H);
    const steps = Array.from(root.querySelectorAll<HTMLElement>('[uiStoryStep]'));
    steps.forEach((s, i) => at(s, (i + 1) * H, H));
    const see = (on: boolean) => { observers.forEach((cb) => cb([{ isIntersecting: on } as IntersectionObserverEntry], null!)); flush(); };
    const scrollTo = (y: number) => { scrolled = y; document.dispatchEvent(new Event('scroll')); flush(); f.detectChanges(); };
    await f.whenStable();
    return { f, h: f.componentInstance, root, steps, see, scrollTo };
  }

  it('puts the lead first, then the visual, then the steps, so the page reads in order without scripts', async () => {
    const { root } = await setup();
    expect(root.textContent!.replace(/\s+/g, ' ').trim()).toBe('LeadVisualOneTwo');
  });

  it('reports the position between panels while it is on screen, and marks the step being read', async () => {
    const { h, steps, see, scrollTo } = await setup();
    see(true);
    scrollTo(H / 2);
    expect(h.seen.at(-1)).toBeCloseTo(0.5);
    scrollTo(H);
    expect(h.seen.at(-1)).toBeCloseTo(1);
    expect(h.step()).toBe(1);
    expect(steps.map((s) => s.hasAttribute('data-active'))).toEqual([true, false]);
    scrollTo(2 * H);
    expect(h.step()).toBe(2);
    expect(steps.map((s) => s.hasAttribute('data-active'))).toEqual([false, true]);
  });

  it('does no work once it has left the screen', async () => {
    const { h, see, scrollTo } = await setup();
    see(true);
    scrollTo(H);
    see(false);
    const before = h.seen.length;
    scrollTo(2 * H);
    expect(h.seen.length).toBe(before);
  });

  it('scrolls to a step set from outside, at once when motion is reduced', async () => {
    const { f, h, see } = await setup();
    see(true);
    const by = vi.fn();
    Object.defineProperty(document, 'scrollingElement', { configurable: true, value: { scrollBy: by } });
    h.step.set(2);
    f.detectChanges();
    expect(by).toHaveBeenCalledWith({ top: 2 * H, behavior: 'instant' });
    delete (document as { scrollingElement?: unknown }).scrollingElement;
  });

  it('measures from the panel it scrolls in, not the window', async () => {
    const f = TestBed.createComponent(Host);
    const panel = f.nativeElement as HTMLElement;
    panel.style.overflowY = 'auto';
    const box = (el: Element, top: number, height: number) => {
      el.getBoundingClientRect = () => ({ top: top - (el === panel ? 0 : scrolled), height, bottom: 0, left: 0, right: 0, width: 0, x: 0, y: 0, toJSON: () => ({}) });
    };
    document.body.append(panel);
    f.detectChanges();
    (panel.querySelector('ui-scroll-story') as HTMLElement).style.display = 'grid';
    box(panel, 100, 400);
    box(panel.querySelector('ui-scroll-story')!, 100, 1200);
    box(panel.querySelector('.visual')!, 100, 400);
    panel.querySelectorAll('[uiStoryStep]').forEach((s, i) => box(s, 500 + i * 400, 400));
    observers.forEach((cb) => cb([{ isIntersecting: true } as IntersectionObserverEntry], null!));
    scrolled = 400;
    document.dispatchEvent(new Event('scroll'));
    flush();
    expect(f.componentInstance.seen.at(-1)).toBeCloseTo(1);
    panel.remove();
  });

  it('can hold the visual at the start side', async () => {
    const { f, h, root } = await setup();
    h.side.set('start');
    f.detectChanges();
    expect(root.querySelector('ui-scroll-story')!.getAttribute('data-visual')).toBe('start');
  });
});
