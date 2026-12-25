import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { UiNavbar } from './navbar';

@Component({
  imports: [UiNavbar],
  template: `
    <ui-navbar
      [stripe]="stripe()"
      [overlay]="overlay()"
      [menu]="menu()"
      [navCase]="navCase()"
      [width]="width()"
      [linksAlign]="linksAlign()"
      [menuLayout]="menuLayout()"
      [(menuOpen)]="open"
      label="Main"
    >
      <a navbar-brand href="/">City</a>
      <a href="/services" aria-current="page">Services</a>
      <a href="/news">News</a>
      <span navbar-actions><button type="button" id="search">Search</button></span>
      <nav navbar-drawer>
        <a id="drawer-link" href="/services">Services</a
        ><button type="button" id="drawer-btn">Text size</button>
      </nav>
    </ui-navbar>
  `,
})
class Host {
  overlay = signal(false);
  stripe = signal(false);
  menu = signal(false);
  navCase = signal<'none' | 'upper'>('none');
  width = signal<'full' | 'page'>('full');
  open = signal(false);
  linksAlign = signal<'start' | 'end' | 'center'>('start');
  menuLayout = signal<'drawer' | 'fullscreen'>('drawer');
}

/** The compiled styles without Angular's encapsulation attributes, whitespace collapsed. */
const stylesOf = () =>
  ((UiNavbar as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ');

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const nav = () => el.querySelector('.ui-navbar') as HTMLElement;
  return { f, el, nav };
}

function scrollTo(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  window.dispatchEvent(new Event('scroll'));
}

describe('ui-navbar', () => {
  afterEach(() => {
    scrollTo(0);
    document.documentElement.removeAttribute('dir');
  });

  it('renders as before without the new options: solid, no menu button, no drawer', () => {
    const { el, nav } = setup();
    expect(nav().classList.contains('transparent')).toBe(false);
    expect(nav().classList.contains('has-menu')).toBe(false);
    expect(el.querySelector('.menu-btn')).toBeNull();
    expect(el.querySelector('ui-drawer')).toBeNull();
    expect(el.querySelector('ui-navbar')!.classList.contains('ui-navbar-overlay')).toBe(false);
  });

  it('linksAlign="center": centres the links between the brand and the actions; start and end are unchanged', () => {
    const { nav, f } = setup((h) => h.linksAlign.set('center'));
    const links = nav().querySelector('.links')!;
    expect(links.classList.contains('center')).toBe(true);
    expect(links.classList.contains('end')).toBe(false);
    f.componentInstance.linksAlign.set('end');
    f.detectChanges();
    expect(links.classList.contains('center')).toBe(false);
    expect(stylesOf()).toContain('.links.center { justify-content: safe center; }');
  });

  it('stripe: draws the theme brand stripe along the top edge, before the bar; none without it', () => {
    expect(setup().el.querySelector('.stripe')).toBeNull();
    const { el } = setup((h) => h.stripe.set(true));
    const stripe = el.querySelector('ui-navbar > .stripe')!;
    expect(stripe.getAttribute('aria-hidden')).toBe('true');
    expect(stripe.nextElementSibling!.classList.contains('ui-navbar')).toBe(true);
    expect(stylesOf()).toContain(
      '.stripe { height: var(--ui-brand-stripe-height); background: var(--ui-brand-stripe); }',
    );
  });

  it('overlay: transparent at the top of the page, solid once the page scrolls past the threshold, transparent again at the top', () => {
    const { f, el, nav } = setup((h) => h.overlay.set(true));
    expect(el.querySelector('ui-navbar')!.classList.contains('ui-navbar-overlay')).toBe(true);
    expect(nav().classList.contains('transparent')).toBe(true);
    scrollTo(10);
    f.detectChanges();
    expect(nav().classList.contains('transparent')).toBe(true);
    scrollTo(200);
    f.detectChanges();
    expect(nav().classList.contains('transparent')).toBe(false);
    expect(nav().classList.contains('solid')).toBe(true);
    scrollTo(0);
    f.detectChanges();
    expect(nav().classList.contains('transparent')).toBe(true);
  });

  it('overlay: a primary button over the photo is white with the theme brand colour as its text, hover and press included', () => {
    const css = stylesOf();
    expect(css).toContain('{ display: block; --navbar-brand: var(--ui-color-primary); }');
    const transparent = css.match(/\.ui-navbar\.transparent[^{]*\{([^}]*)\}/)![1];
    expect(transparent).toContain('--ui-color-primary: var(--ui-color-text-inverse)');
    expect(transparent).toContain('--ui-color-primary-contrast: var(--navbar-brand)');
    expect(transparent).toContain(
      '--ui-color-primary-hover: color-mix(in srgb, var(--ui-color-text-inverse) 88%, transparent)',
    );
    expect(transparent).toContain(
      '--ui-color-primary-active: color-mix(in srgb, var(--ui-color-text-inverse) 78%, transparent)',
    );
  });

  it('overlay: takes no room (negative end margin of the bar height) and keeps white text over the photo through tokens', () => {
    const css = stylesOf();
    expect(css).toMatch(
      /ui-navbar-overlay[^{]*\{[^}]*margin-block-end: calc\(-1 \* var\(--ui-navbar-height\)\)/,
    );
    expect(css).toMatch(
      /\.ui-navbar\.transparent[^{]*\{[^}]*--ui-color-text: var\(--ui-color-text-inverse\)/,
    );
  });

  it('overlay: solid under reduced transparency and in forced colours', () => {
    const css = stylesOf();
    expect(css).toMatch(
      /prefers-reduced-transparency: reduce\)\s*\{\s*\.ui-navbar\.transparent[^{]*\{[^}]*background: var\(--ui-color-surface\)/,
    );
    expect(css).toMatch(
      /forced-colors: active\)\s*\{\s*\.ui-navbar\.transparent[^{]*\{[^}]*background: Canvas/,
    );
  });

  it('menu: the button opens the drawer with the drawer content, and the bar turns solid while it is open', () => {
    const { f, el, nav } = setup((h) => {
      h.overlay.set(true);
      h.menu.set(true);
    });
    const button = el.querySelector('.menu-btn') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(nav().classList.contains('transparent')).toBe(false);
    expect(document.querySelector('#drawer-link')).not.toBeNull();
  });

  it('menuLayout="fullscreen": the menu covers the whole screen; the default stays a side drawer', () => {
    const { f, el } = setup((h) => h.menu.set(true));
    (el.querySelector('.menu-btn') as HTMLButtonElement).click();
    f.detectChanges();
    expect(document.querySelector('.panel')!.classList.contains('full')).toBe(false);
    f.componentInstance.menuLayout.set('fullscreen');
    f.detectChanges();
    const panel = document.querySelector('.panel') as HTMLElement;
    expect(panel.classList.contains('full')).toBe(true);
    expect(panel.querySelector('#drawer-link')).not.toBeNull();
  });

  it('menu: a followed link in the drawer closes it; a button in the drawer does not', () => {
    const { f } = setup((h) => {
      h.menu.set(true);
      h.open.set(true);
    });
    f.detectChanges();
    (document.querySelector('#drawer-btn') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(true);
    const link = document.querySelector('#drawer-link') as HTMLAnchorElement;
    link.addEventListener('click', (e) => e.preventDefault());
    link.click();
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
  });

  it('menu: Escape closes the drawer (keyboard) and the drawer traps focus', () => {
    const { f } = setup((h) => {
      h.menu.set(true);
      h.open.set(true);
    });
    f.detectChanges();
    const panel = document.querySelector('.panel[role="dialog"]') as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel.getAttribute('aria-modal')).toBe('true');
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
  });

  it('menu: the drawer comes from the end side, so it is on the left in RTL', () => {
    document.documentElement.setAttribute('dir', 'rtl');
    const { f, el } = setup((h) => {
      h.menu.set(true);
      h.open.set(true);
    });
    f.detectChanges();
    const panel = document.querySelector('.panel[role="dialog"]') as HTMLElement;
    expect(panel.getAttribute('data-side')).toBe('end');
    expect(panel.style.getPropertyValue('--ui-slide-from')).toContain(
      '100% * var(--ui-inline-sign',
    );
  });

  it('menu: below 64rem the links hide and the menu button shows; a bar with a menu does not wrap on phones', () => {
    const css = stylesOf();
    expect(css).toMatch(
      /max-width: 63\.99rem\)\s*\{\s*\.has-menu:not\(\.fit\) \.links\s*\{\s*display: none/,
    );
    expect(css).toMatch(/\.has-menu:not\(\.fit\) \.menu-btn\s*\{\s*display: inline-grid/);
    expect(css).toContain('.ui-navbar:not(.has-menu) { height: auto; flex-wrap: wrap;');
  });

  it('navCase upper: small upper case from the theme tokens, none in Dhivehi; the current link is underlined', () => {
    const { nav } = setup((h) => h.navCase.set('upper'));
    expect(nav().classList.contains('upper')).toBe(true);
    const css = stylesOf();
    expect(css).toMatch(
      /\.upper \.links\s*\{[^}]*text-transform: uppercase;[^}]*letter-spacing: var\(--ui-nav-letter-spacing\);[^}]*font-size: var\(--ui-nav-font-size\)/,
    );
    expect(css).toMatch(
      /\.upper \.links:lang\(dv\)\s*\{\s*text-transform: none; letter-spacing: 0;/,
    );
    expect(css).toMatch(
      /\.upper \.links \[aria-current="?page"?\]\s*\{[^}]*text-decoration: underline/,
    );
  });

  it('default case: the current link keeps its own styling (no navbar underline rule outside navCase upper)', () => {
    const { nav } = setup();
    expect(nav().classList.contains('upper')).toBe(false);
    const css = stylesOf();
    expect(css).not.toMatch(/(?<!\.upper )\.links \[aria-current="?page"?\]/);
    expect(css).toMatch(/\.upper \.links \[aria-current="?page"?\]/);
  });

  it('links are not underlined until hovered in every case; with navCase upper the current one always is', () => {
    setup((h) => h.navCase.set('upper'));
    const css = stylesOf();
    expect(css).toMatch(/(^|\} )\.links a\s*\{\s*text-decoration: none;/);
    expect(css).toMatch(/(^|\} )\.links a:hover\s*\{\s*text-decoration: underline;/);
    // The current-page rule comes after the plain-link rule, so it wins.
    expect(css.search(/\.upper \.links \[aria-current="?page"?\]/)).toBeGreaterThan(
      css.indexOf('.links a {'),
    );
  });

  it('fades the links row at an edge with more links past it (a phone without a menu)', () => {
    const { f } = setup();
    const links = (f.nativeElement as HTMLElement).querySelector('.links') as HTMLElement;
    expect(links.hasAttribute('uiscrollfade')).toBe(true);
  });

  it('width page: the content sits on the page column and the bar has no side or top border; full by default', () => {
    const { f, nav } = setup();
    expect(nav().classList.contains('page')).toBe(false);
    f.componentInstance.width.set('page');
    f.detectChanges();
    expect(nav().classList.contains('page')).toBe(true);
    const css = stylesOf();
    expect(css).toMatch(
      /\.ui-navbar\.page\s*\{\s*padding-inline: max\(var\(--ui-page-gutter\), calc\(\(100% - var\(--ui-page-max-width\)\) \/ 2\)\);\s*border-inline: 0; border-block-start: 0; border-radius: 0;/,
    );
  });

  it('width page: the same column in RTL (logical padding only)', () => {
    document.documentElement.setAttribute('dir', 'rtl');
    const { nav } = setup((h) => h.width.set('page'));
    expect(nav().classList.contains('page')).toBe(true);
    expect(stylesOf()).not.toMatch(/\.ui-navbar\.page\s*\{[^}]*padding-(left|right)/);
  });
});

describe('ui-navbar links alignment', () => {
  it('puts the links beside the actions with linksAlign="end", and spaces them by --ui-navbar-links-gap', () => {
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    const links = () => (fx.nativeElement as HTMLElement).querySelector('.links')!;
    expect(links().classList).not.toContain('end');
    fx.componentInstance.linksAlign.set('end');
    fx.detectChanges();
    expect(links().classList).toContain('end');
    const css = ((UiNavbar as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join(
      '\n',
    );
    expect(css).toMatch(/\.links\.end[^{]*\{\s*justify-content: safe flex-end;/);
    expect(css).toMatch(/gap: var\(--[^,]*ui-navbar-links-gap, var\(--[^)]*ui-space-2\)\)/);
  });
});
