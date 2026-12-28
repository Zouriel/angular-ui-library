import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideUiStrings } from '@zouriel/ui';
import { UiHtvsViewer, uiHtvsAddress } from './htvs-viewer';

@Component({
  imports: [UiHtvsViewer],
  template: `<ui-htvs-viewer title="The story" [src]="src()" [html]="html()" [links]="links()" [interactive]="interactive()" [fullscreen]="full()" [timeout]="1000"
    (loaded)="log.push('loaded')" (failed)="log.push('failed')" (message)="heard.push($event)" />`,
})
class Host {
  src = signal<string | null>(null);
  html = signal<string | null>('<p>Once</p>');
  links = signal(false);
  interactive = signal(true);
  full = signal(false);
  log: string[] = [];
  heard: unknown[] = [];
  viewer = viewChild.required(UiHtvsViewer);
}

function setup(change?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  change?.(f.componentInstance);
  f.detectChanges();
  const el = f.nativeElement.querySelector('ui-htvs-viewer') as HTMLElement;
  const frame = () => el.querySelector('iframe');
  return { f, h: f.componentInstance, el, frame, arrive: () => { frame()!.dispatchEvent(new Event('load')); f.detectChanges(); } };
}

describe('UiHtvsViewer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('never gives the page an origin, however it is set up', () => {
    for (const links of [false, true]) for (const html of ['<p>Once</p>', null]) {
      const { frame } = setup((h) => { h.links.set(links); h.html.set(html); h.src.set('https://example.com/story/'); });
      const sandbox = frame()!.getAttribute('sandbox')!.split(' ');
      expect(sandbox).toContain('allow-scripts');
      expect(sandbox).not.toContain('allow-same-origin');
      expect(sandbox.some((s) => s.startsWith('allow-top-navigation'))).toBe(false);
      expect(sandbox.includes('allow-popups')).toBe(links);
      expect(frame()!.getAttribute('referrerpolicy')).toBe('no-referrer');
      TestBed.resetTestingModule();
    }
  });

  it('shows the HTML when it has some, else the address', () => {
    const { f, h, frame } = setup((x) => x.src.set('https://example.com/story/'));
    expect(frame()!.getAttribute('srcdoc')).toBe('<p>Once</p>');
    expect(frame()!.hasAttribute('src')).toBe(false);
    h.html.set(null);
    f.detectChanges();
    expect(frame()!.getAttribute('src')).toBe('https://example.com/story/');
    expect(frame()!.hasAttribute('srcdoc')).toBe(false);
    expect(frame()!.title).toBe('The story');
  });

  it('opens only web addresses, addresses on this site and blobs', () => {
    for (const ok of ['https://a.test/x', 'http://a.test', '/r/abc', 'story/index.html', 'blob:https://a.test/1']) expect(uiHtvsAddress(ok), ok).toBe(ok);
    for (const no of ['javascript:alert(1)', ' JavaScript:alert(1)', 'java\nscript:alert(1)', 'data:text/html,<p>', 'file:///etc/hosts', 'https://', '', null]) expect(uiHtvsAddress(no), String(no)).toBeNull();
    const { h, el, frame } = setup((x) => { x.html.set(null); x.src.set('javascript:alert(1)'); });
    expect(frame()).toBeNull();
    expect(h.log).toEqual(['failed']);
    expect(el.querySelector('.again')).toBeNull();
  });

  it('is busy until the page arrives, and says so once', () => {
    const { h, el, frame, arrive } = setup();
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('ui-spinner')).not.toBeNull();
    expect(frame()!.classList).not.toContain('ready');
    arrive();
    arrive();
    expect(el.hasAttribute('aria-busy')).toBe(false);
    expect(el.querySelector('ui-spinner')).toBeNull();
    expect(frame()!.classList).toContain('ready');
    expect(h.log).toEqual(['loaded']);
    vi.advanceTimersByTime(5000);
    expect(h.log).toEqual(['loaded']);
  });

  it('gives up after the timeout, tries again, and still takes a page that comes late', () => {
    const { f, h, el, arrive } = setup();
    vi.advanceTimersByTime(1001);
    f.detectChanges();
    expect(h.log).toEqual(['failed']);
    expect(el.querySelector('[role=alert]')!.textContent).toContain("This page didn't open.");
    (el.querySelector('.again') as HTMLButtonElement).click();
    f.detectChanges();
    expect(h.viewer().state()).toBe('loading');
    vi.advanceTimersByTime(1001);
    f.detectChanges();
    arrive();
    expect(h.log).toEqual(['failed', 'failed', 'loaded']);
    expect(el.querySelector('[role=alert]')).toBeNull();
  });

  it('starts again for another page', () => {
    const { f, h, arrive } = setup();
    arrive();
    h.html.set('<p>Another</p>');
    f.detectChanges();
    expect(h.viewer().state()).toBe('loading');
    arrive();
    expect(h.log).toEqual(['loaded', 'loaded']);
  });

  it('hears its own page and nobody else, and can answer it', () => {
    const { h, frame } = setup();
    const w = frame()!.contentWindow!;
    const said = vi.spyOn(w, 'postMessage').mockImplementation(() => undefined);
    window.dispatchEvent(new MessageEvent('message', { data: 'stranger', source: window }));
    window.dispatchEvent(new MessageEvent('message', { data: { page: 2 }, source: w }));
    expect(h.heard).toEqual([{ page: 2 }]);
    h.viewer().tell({ name: 'Aisha' });
    expect(said).toHaveBeenCalledWith({ name: 'Aisha' }, '*');
  });

  it('is a picture when it is not interactive', () => {
    const { f, h, el, frame } = setup();
    expect(frame()!.hasAttribute('tabindex')).toBe(false);
    h.interactive.set(false);
    f.detectChanges();
    expect(el.classList).toContain('still');
    expect(frame()!.getAttribute('tabindex')).toBe('-1');
    expect(frame()!.getAttribute('aria-hidden')).toBe('true');
    const css = (UiHtvsViewer as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('');
    expect(css).toMatch(/\.still[^{]*iframe[^{]*{[^}]*pointer-events: *none/);
  });

  it('covers the window where there is no Fullscreen API, and comes back', async () => {
    TestBed.configureTestingModule({ providers: [provideUiStrings({ exitFullscreen: 'Back' })] });
    const { f, el } = setup((h) => h.full.set(true));
    const button = el.querySelector<HTMLButtonElement>('.full')!;
    expect(button.getAttribute('aria-label')).toBe('Fullscreen');
    expect(button.querySelector('path[stroke]')).not.toBeNull();
    button.click();
    await Promise.resolve();
    f.detectChanges();
    expect(el.classList).toContain('covers');
    expect(button.getAttribute('aria-label')).toBe('Back');
    button.click();
    f.detectChanges();
    expect(el.classList).not.toContain('covers');
  });

  it('uses the Fullscreen API where there is one', async () => {
    const { f, el } = setup((h) => h.full.set(true));
    const ask = vi.fn(async () => undefined);
    el.requestFullscreen = ask;
    el.querySelector<HTMLButtonElement>('.full')!.click();
    await Promise.resolve();
    f.detectChanges();
    expect(ask).toHaveBeenCalledOnce();
    expect(el.classList).not.toContain('covers');
  });
});
