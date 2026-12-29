import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { UI_LINK_NAVIGATOR } from '@zouriel/ui';
import { UiCoverCard, UiCoverGrid } from './cover-card';

@Component({
  imports: [UiCoverCard],
  template: `
    <ui-cover-card
      title="The Tide Keeper"
      [src]="src()"
      alt="A lighthouse"
      [href]="href()"
      creator="Mira Sol"
      creatorHref="/u/mira"
      [meta]="['12 chapters', '3.4K reads']"
      badge="New"
      [progress]="progress()"
      [colors]="['#111111', '#222222']"
      [loading]="loading()"
      (activate)="activations.set(activations() + 1)"
    >
      <button cover-action type="button" class="save">Save</button>
    </ui-cover-card>
  `,
})
class Host {
  src = signal<string | null>('cover.jpg');
  href = signal<string | null>('/s/tide');
  progress = signal<number | null>(140);
  loading = signal(false);
  activations = signal(0);
}

function make(navigate = vi.fn()) {
  TestBed.configureTestingModule({ providers: [{ provide: UI_LINK_NAVIGATOR, useValue: { navigate } }] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  return { f, navigate, el: f.nativeElement as HTMLElement };
}
const click = (el: Element, init: MouseEventInit = {}) => {
  const e = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  el.dispatchEvent(e);
  return e;
};

describe('UiCoverCard', () => {
  it('makes the cover and title one link, the creator a second, and keeps the action outside both', () => {
    const { el } = make();
    const links = el.querySelectorAll('a');
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('/s/tide');
    expect(links[0].querySelector('img')!.getAttribute('alt')).toBe('A lighthouse');
    expect(links[0].textContent).toContain('The Tide Keeper');
    expect(links[1].getAttribute('href')).toBe('/u/mira');
    expect(el.querySelector('.save')!.closest('a, button.main')).toBeNull();
    expect(el.querySelector('.meta')!.textContent).toBe('12 chapters · 3.4K reads');
    expect(el.querySelector('ui-badge')!.textContent).toContain('New');
  });

  it('hands a plain click on an internal link to the app, leaves modified clicks, and never opens from the action', () => {
    const { f, el, navigate } = make();
    el.addEventListener('click', (e) => e.preventDefault()); // jsdom cannot navigate
    click(el.querySelector('a.main')!);
    expect(navigate).toHaveBeenCalledWith('/s/tide', expect.anything());
    navigate.mockClear();
    click(el.querySelector('a.main')!, { ctrlKey: true });
    click(el.querySelector('.save')!);
    expect(navigate).not.toHaveBeenCalled();
    click(el.querySelector('a.creator')!);
    expect(navigate).toHaveBeenCalledWith('/u/mira', expect.anything());
    expect(f.componentInstance.activations()).toBe(0);
  });

  it('is a button that emits activate without an href, and the action does not press it', () => {
    const { f, el } = make();
    f.componentInstance.href.set(null);
    f.detectChanges();
    click(el.querySelector('.save')!);
    expect(f.componentInstance.activations()).toBe(0);
    click(el.querySelector('button.main')!);
    expect(f.componentInstance.activations()).toBe(1);
  });

  it('shows the gradient when there is no picture or it fails, and tries a new src again', () => {
    const { f, el } = make();
    expect(el.querySelector('img')).not.toBeNull();
    el.querySelector('img')!.dispatchEvent(new Event('error'));
    f.detectChanges();
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector<HTMLElement>('.cover')!.style.background).toContain('linear-gradient');
    f.componentInstance.src.set('other.jpg');
    f.detectChanges();
    expect(el.querySelector('img')!.getAttribute('src')).toBe('other.jpg');
  });

  it('clamps progress to 0-100, says it in words, and draws none when null', () => {
    const { f, el } = make();
    expect(el.querySelector<HTMLElement>('.fill')!.style.width).toBe('100%');
    expect(el.textContent).toContain('100% done');
    f.componentInstance.progress.set(null);
    f.detectChanges();
    expect(el.querySelector('.track')).toBeNull();
  });

  it('shows skeletons and no links while loading', () => {
    const { f, el } = make();
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(el.querySelectorAll('ui-skeleton').length).toBe(3);
    expect(el.querySelector('a, button')).toBeNull();
    expect(el.querySelector('ui-cover-card')!.getAttribute('aria-busy')).toBe('true');
  });

  it('clamps the title to two lines and stops the lift under reduced motion', () => {
    const css = (UiCoverCard as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('\n');
    expect(css).toContain('-webkit-line-clamp: 2');
    expect(css).toMatch(/prefers-reduced-motion[^}]*\{[^}]*transition: none/);
  });
});

describe('UiCoverGrid', () => {
  it('fills columns of at least min, and never fewer than two', () => {
    @Component({ imports: [UiCoverGrid], template: `<ui-cover-grid [min]="200" [gap]="3"><span>a</span></ui-cover-grid>` })
    class GridHost {}
    const f = TestBed.createComponent(GridHost);
    f.detectChanges();
    const grid = f.nativeElement.querySelector('ui-cover-grid') as HTMLElement;
    expect(grid.style.gridTemplateColumns).toContain('min(200px, calc((100% - var(--ui-space-3)) / 2))');
    expect(grid.style.gap).toBe('var(--ui-space-3)');
  });
});
