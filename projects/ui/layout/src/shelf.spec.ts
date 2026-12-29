import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { UI_LINK_NAVIGATOR } from '@zouriel/ui';
import { UiShelf } from './shelf';

@Component({
  imports: [UiShelf],
  template: `
    <ui-shelf heading="Trending" description="This week" [href]="href()" [linkLabel]="linkLabel()" [itemWidth]="150">
      <div>one</div>
      <div>two</div>
    </ui-shelf>
  `,
})
class Host {
  href = signal<string | null>('/trending');
  linkLabel = signal<string | null>(null);
}

function make() {
  const navigate = vi.fn();
  TestBed.configureTestingModule({ providers: [{ provide: UI_LINK_NAVIGATOR, useValue: { navigate } }] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const track = el.querySelector<HTMLElement>('.track')!;
  const scrollBy = vi.fn();
  track.scrollBy = scrollBy as typeof track.scrollBy;
  /** Puts the row somewhere and lets the shelf look. */
  const at = (scrollLeft: number, scrollWidth: number, clientWidth: number) => {
    Object.defineProperties(track, {
      scrollLeft: { configurable: true, value: scrollLeft },
      scrollWidth: { configurable: true, value: scrollWidth },
      clientWidth: { configurable: true, value: clientWidth },
    });
    track.dispatchEvent(new Event('scroll'));
    f.detectChanges();
  };
  const arrows = () => Array.from(el.querySelectorAll('.nav')).map((n) => n.querySelector('button')!.getAttribute('aria-label'));
  return { f, el, at, arrows, scrollBy, navigate };
}

describe('UiShelf', () => {
  it('names itself by its heading, projects the items and links "See all"', () => {
    const { el, f, navigate } = make();
    const section = el.querySelector('section')!;
    expect(el.querySelector('#' + section.getAttribute('aria-labelledby'))!.textContent).toBe('Trending');
    expect(el.querySelectorAll('.track > div').length).toBe(2);
    const all = el.querySelector<HTMLAnchorElement>('a.all')!;
    expect(all.textContent!.trim()).toBe('See all');
    f.componentInstance.linkLabel.set('All stories');
    f.detectChanges();
    expect(all.textContent!.trim()).toBe('All stories');
    all.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    expect(navigate).toHaveBeenCalledWith('/trending', expect.anything());
    f.componentInstance.href.set(null);
    f.detectChanges();
    expect(el.querySelector('a.all')).toBeNull();
  });

  it('shows an arrow only where there is somewhere to go', () => {
    const { at, arrows } = make();
    at(0, 300, 300);
    expect(arrows()).toEqual([]);
    at(0, 900, 300);
    expect(arrows()).toEqual(['Scroll forward']);
    at(200, 900, 300);
    expect(arrows()).toEqual(['Scroll back', 'Scroll forward']);
    at(600, 900, 300);
    expect(arrows()).toEqual(['Scroll back']);
    // RTL counts down from 0.
    at(-600, 900, 300);
    expect(arrows()).toEqual(['Scroll back']);
  });

  it('pages the row by most of its width', () => {
    const { at, el, scrollBy } = make();
    at(200, 900, 300);
    el.querySelector<HTMLElement>('.forward button')!.click();
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 240, behavior: 'smooth' });
    el.querySelector<HTMLElement>('.back button')!.click();
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -240, behavior: 'smooth' });
  });

  it('gives items their width and never widens the page', () => {
    const { el } = make();
    expect((el.querySelector('ui-shelf') as HTMLElement).style.getPropertyValue('--_item')).toBe('150px');
    const css = (UiShelf as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('\n');
    expect(css).toMatch(/\[_nghost[^\]]*\] \{[^}]*min-width: 0/);
    expect(css).toMatch(/pointer: fine[^}]*\{[^}]*inline-flex/);
    expect(css).toMatch(/\.nav[^{]*\{\s*display: none/);
  });
});
