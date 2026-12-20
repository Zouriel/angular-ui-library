import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiSiteHero } from './site-hero';

@Component({
  imports: [UiSiteHero],
  template: `<ui-site-hero heading="Welcome" lede="A short line." [copy]="copy()"><nav>Links</nav></ui-site-hero>`,
})
class Host {
  copy = signal<'wide' | 'narrow'>('wide');
}

describe('ui-site-hero copy width', () => {
  it('is wide by default and holds the copy to one ~640px column when narrow', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const hero = (f.nativeElement as HTMLElement).querySelector('ui-site-hero')!;
    expect(hero.getAttribute('data-copy')).toBe('wide');
    f.componentInstance.copy.set('narrow');
    f.detectChanges();
    expect(hero.getAttribute('data-copy')).toBe('narrow');
    const styles = ((UiSiteHero as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\[_ng(host|content)-%COMP%\]/g, '').replace(/["']/g, '').replace(/\s+/g, ' ');
    // Projected content (the row of links) is held to the column too, not only the hero's own heading.
    const nav = hero.querySelector('nav') as HTMLElement;
    expect(getComputedStyle(nav).maxWidth).toBe('640px');
    expect(styles).toMatch(/data-copy=narrow\]\s*\.inner\s*>\s*\*\s*\{[^}]*max-width: 640px/);
  });
});
