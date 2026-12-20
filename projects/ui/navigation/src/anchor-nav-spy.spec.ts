import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UiAnchorNav, type UiAnchorItem } from './anchor-nav';

/** A stand-in IntersectionObserver: the test says which sections enter or leave the band. */
class FakeObserver {
  static last: FakeObserver;
  readonly targets: Element[] = [];
  constructor(readonly callback: IntersectionObserverCallback) { FakeObserver.last = this; }
  observe(el: Element) { this.targets.push(el); }
  disconnect() {}
  fire(changes: Record<string, boolean>) {
    const entries = Object.entries(changes).map(([id, isIntersecting]) => ({ target: document.getElementById(id)!, isIntersecting }));
    this.callback(entries as unknown as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  }
}

@Component({
  imports: [UiAnchorNav],
  template: `
    <ui-anchor-nav appearance="tabs" [items]="items" />
    <section id="s-people">People</section>
    <section id="s-budget">Budget</section>
    <section id="s-jobs">Jobs</section>
  `,
})
class Host {
  items: UiAnchorItem[] = [
    { id: 's-people', label: 'People' },
    { id: 's-budget', label: 'Budget' },
    { id: 's-jobs', label: 'Jobs' },
  ];
}

let original: typeof IntersectionObserver | undefined;
beforeEach(() => {
  original = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  if (original) globalThis.IntersectionObserver = original;
  else delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
});

async function setup(firstTop: number) {
  const fixture = TestBed.createComponent(Host);
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  fixture.detectChanges();
  const first = el.querySelector('#s-people') as HTMLElement;
  first.getBoundingClientRect = () => ({ top: firstTop }) as DOMRect;
  await Promise.resolve();
  fixture.detectChanges();
  const current = () => [...el.querySelectorAll('button.link')].filter((b) => b.classList.contains('active')).map((b) => b.textContent!.trim());
  const fire = (changes: Record<string, boolean>) => { FakeObserver.last.fire(changes); fixture.detectChanges(); };
  return { el, current, fire, first };
}

describe('ui-anchor-nav current section', () => {
  it('lights the first tab at the top of the page, above the first section', async () => {
    const { el, current } = await setup(600);
    expect(FakeObserver.last.targets.map((t) => t.id)).toEqual(['s-people', 's-budget', 's-jobs']);
    expect(current()).toEqual(['People']);
    el.remove();
  });

  it('forgets sections that leave the band: sections stacked while loading do not leave the last tab lit', async () => {
    const { el, current, fire } = await setup(600);
    // While the page loads every section is in the band; the lowest wins.
    fire({ 's-people': true, 's-budget': true, 's-jobs': true });
    expect(current()).toEqual(['Jobs']);
    // They grow out of it once the content arrives: back to the first tab, the page is at its top.
    fire({ 's-people': false, 's-budget': false, 's-jobs': false });
    expect(current()).toEqual(['People']);
    fire({ 's-budget': true });
    expect(current()).toEqual(['Budget']);
    el.remove();
  });

  it('keeps the last current tab between sections once past the first', async () => {
    const { el, current, fire, first } = await setup(600);
    first.getBoundingClientRect = () => ({ top: -900 }) as DOMRect;
    fire({ 's-budget': true });
    fire({ 's-budget': false });
    expect(current()).toEqual(['Budget']);
    el.remove();
  });
});
