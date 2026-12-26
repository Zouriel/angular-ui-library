import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiSiteHero } from './site-hero';

@Component({
  imports: [UiSiteHero],
  template: `
    <ui-site-hero [src]="src()" [alt]="alt()" heading="Services for residents" lede="Pay, apply and report online."
                  eyebrow="City council" [size]="size()" [overlap]="overlap()" srcset="/a-800.jpg 800w, /a-1600.jpg 1600w">
      <nav hero-breadcrumbs id="crumbs">Home</nav>
      <input hero-search id="search" aria-label="Search" />
      <span hero-caption id="caption">The causeway</span>
    </ui-site-hero>
  `,
})
class Host {
  src = signal<string | null>('/a.jpg');
  alt = signal('');
  size = signal<'home' | 'section'>('home');
  overlap = signal(false);
}

const stylesOf = () =>
  ((UiSiteHero as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ');

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-site-hero', () => {
  it('renders one h1 that labels the section, the lede, eyebrow and the projected search, caption and breadcrumbs', () => {
    const { el } = setup();
    const h1 = el.querySelectorAll('h1');
    expect(h1.length).toBe(1);
    expect(h1[0].textContent).toBe('Services for residents');
    expect(el.querySelector('section')!.getAttribute('aria-labelledby')).toBe(h1[0].id);
    expect(el.querySelector('.lede')!.textContent).toBe('Pay, apply and report online.');
    expect(el.querySelector('.eyebrow')!.textContent).toBe('City council');
    expect(el.querySelector('.search #search')).not.toBeNull();
    expect(el.querySelector('.caption #caption')).not.toBeNull();
    expect(el.querySelector('.crumbs #crumbs')).not.toBeNull();
  });

  it('loads the picture eagerly with high priority and responsive sources; decorative by default, described when alt is given', () => {
    const { f, el } = setup();
    const img = el.querySelector('img.photo') as HTMLImageElement;
    expect(img.getAttribute('fetchpriority')).toBe('high');
    expect(img.getAttribute('loading')).toBeNull();
    expect(img.getAttribute('srcset')).toContain('1600w');
    expect(img.getAttribute('sizes')).toBe('100vw');
    expect(img.getAttribute('alt')).toBe('');
    f.componentInstance.alt.set('The causeway at dusk');
    f.detectChanges();
    expect(img.getAttribute('alt')).toBe('The causeway at dusk');
  });

  it('without a picture shows the hero gradient and no img', () => {
    const { el } = setup((h) => h.src.set(null));
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('ui-site-hero')!.classList.contains('no-image')).toBe(true);
    expect(stylesOf()).toContain('background: var(--ui-gradient-hero);');
  });

  it('puts the scrim token over the picture and leaves room for an overlay navbar', () => {
    const css = stylesOf();
    expect(css).toContain('.shade { position: absolute; inset: 0; z-index: -1; background: var(--ui-scrim-hero);');
    expect(css).toContain('padding-block: calc(var(--ui-navbar-height) + var(--ui-space-8))');
  });

  it('overlap: sets the overlap room (44px, 64px from 48rem) and adds it to the bottom padding', () => {
    const { f, el } = setup();
    const host = el.querySelector('ui-site-hero') as HTMLElement;
    expect(host.classList.contains('overlap')).toBe(false);
    f.componentInstance.overlap.set(true);
    f.detectChanges();
    expect(host.classList.contains('overlap')).toBe(true);
    const css = stylesOf();
    expect(css).toContain('.overlap { --ui-site-hero-overlap: 44px; }');
    expect(css).toMatch(/min-width: 48rem\) \{ \.overlap \{ --ui-site-hero-overlap: 64px; \} \}/);
    expect(css).toContain('+ var(--ui-site-hero-overlap))');
  });

  it('section size: shorter, centred from 64rem; home size grows to 520 and 620px', () => {
    const { f, el } = setup();
    const host = el.querySelector('ui-site-hero') as HTMLElement;
    expect(host.getAttribute('data-size')).toBe('home');
    f.componentInstance.size.set('section');
    f.detectChanges();
    expect(host.getAttribute('data-size')).toBe('section');
    const css = stylesOf();
    expect(css).toContain('[data-size="section"] .hero { min-height: 430px; justify-content: center; text-align: center; }');
    expect(css).toContain('[data-size="home"] .hero { min-height: 620px; }');
  });

  it('section size with narrow copy keeps the copy at the start side from 64rem (Figma v2 page heroes)', () => {
    const css = stylesOf();
    expect(css).toMatch(/\[data-size="section"\]\[data-copy="narrow"\][^{]*\.hero \{ text-align: start; \}/);
    expect(css).toMatch(/\[data-size="section"\]\[data-copy="narrow"\][^{]*\.inner \{ align-items: flex-start; \}/);
    // It comes after the centring rule, and is more specific, so it wins.
    expect(css.indexOf('[data-copy="narrow"]')).toBeGreaterThan(css.indexOf('justify-content: center; text-align: center;'));
  });

  it('RTL: logical padding and the caption at the inline end; Dhivehi eyebrow without upper case', () => {
    const css = stylesOf();
    expect(css).toContain('padding-inline: var(--ui-site-hero-pad)');
    expect(css).toContain('inset-inline-end: var(--ui-site-hero-pad)');
    expect(css).toContain('.eyebrow:lang(dv) { text-transform: none; letter-spacing: 0; }');
    expect(css).not.toMatch(/\b(left|right):/);
  });
});
