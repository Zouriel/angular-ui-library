import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// The built copy, as the components use: spec files share a window, and a second copy of this module there would
// take the entries of the first for its own leftovers.
import { uiAfterBack, uiCloseOnBack } from '@zouriel/ui/behaviors';

@Component({ template: '' })
class Host {
  readonly sheet = signal(false);
  readonly chat = signal(false);
  saving = false;
  constructor() {
    uiCloseOnBack(this.sheet, () => { if (!this.saving) this.sheet.set(false); });
    uiCloseOnBack(this.chat, () => this.chat.set(false));
  }
}

const wait = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));
const mark = () => (window.history.state as Record<string, unknown> | null)?.['uiBack'] ?? 0;

describe('uiCloseOnBack', () => {
  let f: ReturnType<typeof TestBed.createComponent<Host>>;
  const settle = async () => { f.detectChanges(); await wait(); f.detectChanges(); };
  const back = async () => { window.history.back(); await wait(); await settle(); };

  beforeEach(async () => {
    window.history.pushState({ page: 'before' }, '', '#before');
    window.history.pushState({ page: 'here' }, '', '#here');
    f = TestBed.createComponent(Host);
    await settle();
  });
  afterEach(async () => { f.destroy(); await wait(); });

  it('closes what is open and stays on the page; the next Back is the page\'s own', async () => {
    f.componentInstance.chat.set(true);
    await settle();
    expect(window.history.state).toEqual({ page: 'here', uiBack: 1 });
    await back();
    expect(f.componentInstance.chat()).toBe(false);
    expect(window.location.hash).toBe('#here');
    await back();
    expect(window.location.hash).toBe('#before');
  });

  it('closed another way, it leaves no extra step behind', async () => {
    f.componentInstance.chat.set(true);
    await settle();
    f.componentInstance.chat.set(false);
    await settle();
    expect(window.history.state).toEqual({ page: 'here' });
    await back();
    expect(window.location.hash).toBe('#before');
  });

  it('closes the topmost first, one at a time', async () => {
    f.componentInstance.sheet.set(true);
    await settle();
    f.componentInstance.chat.set(true);
    await settle();
    await back();
    expect([f.componentInstance.sheet(), f.componentInstance.chat()]).toEqual([true, false]);
    await back();
    expect(f.componentInstance.sheet()).toBe(false);
    expect(window.location.hash).toBe('#here');
  });

  it('keeps one step when one gives way to another', async () => {
    f.componentInstance.sheet.set(true);
    await settle();
    f.componentInstance.sheet.set(false);
    f.componentInstance.chat.set(true);
    await settle();
    expect(f.componentInstance.chat()).toBe(true);
    expect(mark()).toBe(1);
  });

  it('opened again while its step is being taken away, it stays open and Back still closes it', async () => {
    f.componentInstance.chat.set(true);
    await settle();
    f.componentInstance.chat.set(false);
    f.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    f.componentInstance.chat.set(true);
    await settle();
    await settle();
    expect(f.componentInstance.chat()).toBe(true);
    await back();
    expect(f.componentInstance.chat()).toBe(false);
    expect(window.location.hash).toBe('#here');
  });

  it('stays open when closing is refused, and Back asks again', async () => {
    f.componentInstance.saving = true;
    f.componentInstance.sheet.set(true);
    await settle();
    await back();
    expect(f.componentInstance.sheet()).toBe(true);
    expect(mark()).toBe(1);
    f.componentInstance.saving = false;
    await back();
    expect(f.componentInstance.sheet()).toBe(false);
    expect(window.location.hash).toBe('#here');
  });

  it('undoes the jump to the top a router makes of its own step back, once', async () => {
    // jsdom doesn't scroll: a stand-in that does.
    let y = 900;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => y);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(((_x: number, to: number) => { y = to; }) as never);
    const restoration = window.history.scrollRestoration;
    const top = () => { y = 0; window.dispatchEvent(new Event('scroll')); };
    try {
      window.history.scrollRestoration = 'manual';
      f.componentInstance.chat.set(true);
      await settle();
      window.history.back();
      await wait(20);
      top();
      expect(y).toBe(900);
      expect(document.documentElement.style.scrollBehavior).toBe('');
      top();
      expect(y).toBe(0);
      // Going to another page is left alone.
      y = 900;
      window.history.back();
      await wait(20);
      top();
      expect(y).toBe(0);
      expect(scrollTo).toHaveBeenCalledTimes(1);
    } finally {
      window.history.scrollRestoration = restoration;
      vi.restoreAllMocks();
    }
  });

  it('uiAfterBack waits for the step back of what just closed, and only for that', async () => {
    const seen: unknown[] = [];
    uiAfterBack(() => seen.push('now'));
    expect(seen).toEqual(['now']);
    f.componentInstance.chat.set(true);
    await settle();
    f.componentInstance.chat.set(false);
    f.detectChanges();
    uiAfterBack(() => seen.push(window.history.state));
    expect(seen).toEqual(['now']);
    await settle();
    expect(seen).toEqual(['now', { page: 'here' }]);
  });

  it('leaves another page\'s history alone when it is taken away after going there', async () => {
    f.componentInstance.chat.set(true);
    await settle();
    window.history.pushState({ page: 'next' }, '', '#next');
    f.destroy();
    await wait();
    expect(window.location.hash).toBe('#next');
  });
});
