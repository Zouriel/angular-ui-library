import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiSiteHero } from './site-hero';

@Component({
  imports: [UiSiteHero],
  template: `<ui-site-hero src="/poster.jpg" [video]="video()" [fullscreen]="fullscreen()" heading="Welcome"
                           [pauseLabel]="pauseLabel()" />`,
})
class Host {
  video = signal<string | null>('/clip.mp4');
  fullscreen = signal(false);
  pauseLabel = signal<string | null>(null);
}

const stylesOf = () =>
  ((UiSiteHero as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ');

let reduced = false;
let play: ReturnType<typeof vi.fn>;
let pause: ReturnType<typeof vi.fn>;

beforeEach(() => {
  reduced = false;
  // The test DOM has no media playback: play and pause flip `paused` and fire the events a browser would.
  play = vi.fn(function (this: HTMLVideoElement) {
    Object.defineProperty(this, 'paused', { value: false, configurable: true });
    this.dispatchEvent(new Event('playing'));
    return Promise.resolve();
  });
  pause = vi.fn(function (this: HTMLVideoElement) {
    Object.defineProperty(this, 'paused', { value: true, configurable: true });
    this.dispatchEvent(new Event('pause'));
  });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play as never);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause as never);
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduced-motion'), media: query }));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  TestBed.tick();
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-site-hero video', () => {
  it('plays a muted, looping, inline clip over the picture, hidden from assistive technology', () => {
    const { el } = setup();
    const clip = el.querySelector('video.photo') as HTMLVideoElement;
    expect(clip.getAttribute('src')).toBe('/clip.mp4');
    expect((el.querySelector('img.photo') as HTMLImageElement).getAttribute('src')).toBe('/poster.jpg');
    expect(clip.muted).toBe(true);
    expect(clip.loop).toBe(true);
    expect(clip.hasAttribute('playsinline')).toBe(true);
    expect(clip.getAttribute('aria-hidden')).toBe('true');
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('keeps the picture showing until the clip plays its first frame, then fades the clip in', () => {
    play = vi.fn(() => Promise.resolve()); // a slow network: play() is asked for, no frame arrives yet
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play as never);
    const { f, el } = setup();
    const clip = el.querySelector('video.photo') as HTMLVideoElement;
    expect(clip.classList.contains('ready')).toBe(false);
    expect(stylesOf()).toContain('.clip { opacity: 0;');
    clip.dispatchEvent(new Event('playing'));
    f.detectChanges();
    expect(clip.classList.contains('ready')).toBe(true);
    expect(stylesOf()).toContain('.clip.ready { opacity: 1; }');
  });

  it('the pause button stops and restarts the clip, its name and pressed state following it', () => {
    const { f, el } = setup();
    const button = el.querySelector('button.motion') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Pause');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    f.detectChanges();
    expect(pause).toHaveBeenCalledTimes(1);
    expect(button.getAttribute('aria-label')).toBe('Play');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    button.click();
    f.detectChanges();
    expect(play).toHaveBeenCalledTimes(2);
    expect(button.getAttribute('aria-label')).toBe('Pause');
  });

  it('takes the button names from pauseLabel and playLabel when given', () => {
    const { el } = setup((h) => h.pauseLabel.set('Pause the film'));
    expect(el.querySelector('button.motion')!.getAttribute('aria-label')).toBe('Pause the film');
  });

  it('does not start the clip when the visitor prefers reduced motion; the poster stays and Play can start it', () => {
    reduced = true;
    const { f, el } = setup();
    expect(play).not.toHaveBeenCalled();
    expect(el.querySelector('video.photo')!.classList.contains('ready')).toBe(false);
    const button = el.querySelector('button.motion') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Play');
    button.click();
    f.detectChanges();
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('without a video: no clip and no pause button', () => {
    const { el } = setup((h) => h.video.set(null));
    expect(el.querySelector('video')).toBeNull();
    expect(el.querySelector('button.motion')).toBeNull();
    expect(el.querySelector('img.photo')).not.toBeNull();
  });

  it('fullscreen fills the screen (svh, with a vh fallback); off by default', () => {
    const { f, el } = setup();
    const host = el.querySelector('ui-site-hero') as HTMLElement;
    expect(host.classList.contains('fullscreen')).toBe(false);
    f.componentInstance.fullscreen.set(true);
    f.detectChanges();
    expect(host.classList.contains('fullscreen')).toBe(true);
    const css = stylesOf();
    expect(css).toContain('--ui-site-hero-bar: calc(var(--ui-assistance-bar-height, 0px) * (1 - var(--ui-assistance-bar-reveals, 0)));');
    expect(css).toContain('min-height: max(400px, calc(100svh - var(--ui-site-hero-offset, 0px) - var(--ui-site-hero-bar)));');
  });

  it('on narrow screens the full-screen copy ends above a floating chat launcher and the pause button moves to the left, in either direction', () => {
    const css = stylesOf();
    const narrow = css.slice(css.indexOf('@media (max-width: 63.999rem)'));
    expect(narrow).toContain('.fullscreen .inner');
    expect(narrow).toContain('var(--ui-chat-clearance, 0px)');
    // Left in both directions: the launcher rests at the bottom right even in a right-to-left page.
    expect(narrow).toMatch(/\.fullscreen \.motion[^}]*inset-inline-start: var\(--ui-site-hero-pad\)/);
    // :dir(rtl) on the host itself: Angular rewrites :host-context() combined with :host() into a rule for a host that
    // carries dir="rtl" itself, which never matches a page whose <html> sets it.
    expect(narrow).toMatch(/\.fullscreen:dir\(rtl\)[^{]*\.motion[^}]*inset-inline-start: auto; inset-inline-end: var\(--ui-site-hero-pad\)/);
    expect(narrow).not.toContain('[dir="rtl"].fullscreen');
  });

  it('fullscreen takes off what sits above the hero, measured where it starts on the page', () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { top: this.tagName === 'UI-SITE-HERO' ? 132 : 0, height: 0, width: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() {} } as DOMRect;
    });
    const { el } = setup((h) => h.fullscreen.set(true));
    const host = el.querySelector('ui-site-hero') as HTMLElement;
    expect(host.style.getPropertyValue('--ui-site-hero-offset')).toBe('132px');
    spy.mockRestore();
  });

  it('without fullscreen, no offset is set', () => {
    const { el } = setup();
    expect((el.querySelector('ui-site-hero') as HTMLElement).style.getPropertyValue('--ui-site-hero-offset')).toBe('');
  });
});
