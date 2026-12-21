import { Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiNavbar } from './navbar';
import { UiOfficialBanner } from './official-banner';

@Component({
  imports: [UiNavbar, UiOfficialBanner],
  template: `
    <ui-official-banner text="Official website of the City Council.">
      <ul banner-links><li><a href="/track">Track</a></li></ul>
    </ui-official-banner>
    <ui-navbar [menu]="true" [menuWhen]="menuWhen()" label="Main">
      <a navbar-brand href="/">City</a>
      <a href="/services">Services</a>
      <a href="/news">News</a>
      <span navbar-actions><button type="button">Search</button></span>
      <nav navbar-drawer><a href="/services">Services</a></nav>
    </ui-navbar>
  `,
})
class Host {
  menuWhen = signal<'narrow' | 'overflow'>('overflow');
}

/** Fake layout: every box has a fixed width, the bar and the banner row the width under test. */
let barWidth = 1000;
let rowWidth = 1000;
const widthOf = (el: Element): number => {
  if (el.matches('.brand')) return 200;
  if (el.matches('.links > a')) return 150;
  if (el.matches('.actions')) return 150;
  if (el.matches('.menu-btn')) return 44;
  if (el.matches('.line')) return 400;
  return 0;
};

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  // On HTMLElement.prototype, not Element.prototype: another spec's restored HTMLElement spy leaves an own
  // getBoundingClientRect there, which shadowed an Element spy, so these widths read 0 in some test orders.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return { width: widthOf(this) } as DOMRect; });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.matches('.ui-navbar') ? barWidth : this.matches('.row') ? rowWidth : 0;
  });
  // Computed styles are pinned too, so nothing depends on what the test environment lays out or which stylesheets
  // other tests left behind: no padding, no gaps, the menu button hidden.
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    (el: Element) => ({ paddingInlineStart: '0px', paddingInlineEnd: '0px', columnGap: '0px', display: el.matches('.menu-btn') ? 'none' : 'flex' }) as CSSStyleDeclaration,
  );
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) { return this.matches('ul') ? 300 : 0; });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function render(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  TestBed.tick();
  const el = f.nativeElement as HTMLElement;
  // Measure directly (what every resize callback does), so the test never waits on render hooks or observers.
  const measure = (type: typeof UiNavbar | typeof UiOfficialBanner) =>
    (f.debugElement.query(By.directive(type)).componentInstance as { measure(): void }).measure();
  const resize = () => { measure(UiNavbar); measure(UiOfficialBanner); f.detectChanges(); };
  return { el, resize, nav: () => el.querySelector('.ui-navbar') as HTMLElement, links: () => el.querySelector('ui-official-banner .links') as HTMLElement };
}

describe('ui-navbar menuWhen="overflow"', () => {
  // brand 200 + two links 300 + actions 150 (+ gaps) needs about 650px.
  it('is the full bar while brand, links and actions fit, and the menu bar once they do not', () => {
    barWidth = 1000;
    const { nav, resize } = render();
    resize();
    expect(nav().classList).toContain('fit');
    expect(nav().classList).not.toContain('collapsed');
    barWidth = 600;
    resize();
    expect(nav().classList).toContain('collapsed');
    barWidth = 1000;
    resize();
    expect(nav().classList).not.toContain('collapsed');
  });

  it('keeps the fixed 64rem switch by default', () => {
    barWidth = 600;
    const { nav, resize } = render((h) => h.menuWhen.set('narrow'));
    resize();
    expect(nav().classList).not.toContain('fit');
    expect(nav().classList).not.toContain('collapsed');
  });

  it('never wraps links in fit mode, hides them out of reach when collapsed, and keeps the actions at the far end', () => {
    const css = ((UiNavbar as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\[_ng(content|host)-%COMP%\]/g, '').replace(/\s+/g, ' ');
    expect(css).toMatch(/\.fit \.links \{ white-space: nowrap; \}/);
    expect(css).toMatch(/\.fit\.collapsed \.links \{[^}]*visibility: hidden;[^}]*\}/);
    expect(css).toMatch(/\.has-menu:not\(\.fit\) \.links \{ display: none; \}/);
    expect(css).toMatch(/\.has-menu \.actions \{ margin-inline-start: auto; \}/);
  });
});

describe('ui-official-banner links that do not fit', () => {
  // line 400 + links 300 (+ gap) needs about 716px.
  it('shows the links when they fit beside the text and hides them when they would wrap the strip', () => {
    rowWidth = 1000;
    const { links, resize } = render();
    resize();
    expect(links().classList).not.toContain('no-fit');
    rowWidth = 600;
    resize();
    expect(links().classList).toContain('no-fit');
  });
});
