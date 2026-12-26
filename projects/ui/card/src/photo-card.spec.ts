import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiPhotoCard, UiPhotoGrid } from './photo-card';
import { UiHelpBand } from './help-band';
import { UiLeaderBlock } from './leader-block';
import { UiProjectCard } from './project-card';

@Component({
  imports: [UiPhotoCard, UiPhotoGrid, UiHelpBand, UiLeaderBlock, UiProjectCard],
  template: `
    <ui-photo-grid [variant]="variant()" label="Explore">
      <ui-photo-card href="/services" src="/a.jpg" title="Council services" description="Permits and payments" kicker="Services" size="xl" />
      <ui-photo-card href="/explore" [src]="null" title="Explore" size="sm" />
    </ui-photo-grid>
    <ui-help-band heading="Need help?" text="Call or visit an office." src="/h.jpg" [bridge]="true">
      <a help-actions id="help-action" href="/contact">Contact us</a>
    </ui-help-band>
    <ui-leader-block quote="A city that works for everyone." name="A. Name" role="Mayor" [src]="portrait()" portraitLabel="Photo to come">
      <div leader-links><a id="leader-link" href="/council">The council</a></div>
    </ui-leader-block>
    <ui-photo-grid variant="columns" [columns]="4">
      <ui-project-card title="Harbour works" [href]="projectHref()" src="/p.jpg" tag="Hithadhoo" stage="Building" [progress]="45" progressText="complete" />
    </ui-photo-grid>
  `,
})
class Host {
  variant = signal<'row' | 'bento' | 'columns' | 'mosaic'>('bento');
  portrait = signal<string | null>(null);
  projectHref = signal<string | null>('/projects/harbour');
}

const css = (c: unknown) =>
  ((c as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/"/g, ''); // Angular drops the quotes in ::ng-deep selectors

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-photo-card and ui-photo-grid', () => {
  it('each card is one link over a lazy, decorative picture, in a named list', () => {
    const { el } = setup();
    const grid = el.querySelector('ui-photo-grid')!;
    expect(grid.getAttribute('role')).toBe('list');
    expect(grid.getAttribute('aria-label')).toBe('Explore');
    const card = el.querySelector('ui-photo-card')!;
    expect(card.getAttribute('role')).toBe('listitem');
    const link = card.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/services');
    const img = link.querySelector('img')!;
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('alt')).toBe('');
    expect(link.querySelector('.title')!.textContent).toBe('Council services');
    expect(link.querySelector('.kicker')!.textContent).toBe('Services');
    expect(el.querySelectorAll('ui-photo-card')[1].querySelector('img')).toBeNull();
  });

  it('bento: 2 columns on phones with xl/md/last sm full width; 6 columns from 48rem with sm 2, md 3, xl 6', () => {
    const { el } = setup();
    expect(el.querySelector('ui-photo-grid')!.getAttribute('data-variant')).toBe('bento');
    const s = css(UiPhotoGrid);
    expect(s).toContain('[data-variant=bento] > [data-size=sm]:last-child { grid-column: 1 / -1; }');
    expect(s).toMatch(/min-width: 48rem\)[^@]*\[data-variant=bento\] \{ grid-template-columns: repeat\(6, minmax\(0, 1fr\)\); \}/);
    expect(s).toContain('[data-variant=bento] > [data-size=md] { grid-column: span 3; }');
  });

  it('mosaic: a tall feature, two tiles and a wide fourth on two fixed rows from 900px; first and fourth full width on phones', () => {
    const { el } = setup((h) => h.variant.set('mosaic'));
    expect(el.querySelector('ui-photo-grid')!.getAttribute('data-variant')).toBe('mosaic');
    const s = css(UiPhotoGrid);
    expect(s).toContain('[data-variant=mosaic] > :first-child, [data-variant=mosaic] > :nth-child(4) { grid-column: 1 / -1; }');
    expect(s).toMatch(/min-width: 900px\)[^@]*\[data-variant=mosaic\] \{ grid-template-columns: 1.35fr 1fr 1fr; grid-template-rows: 280px 300px;/);
    expect(s).toContain('[data-variant=mosaic] > :first-child { grid-column: 1; grid-row: 1 / span 2; }');
    expect(s).toContain('[data-variant=mosaic] > :nth-child(4) { grid-column: 2 / span 2; grid-row: 2; }');
    expect(s).toContain('[data-variant=mosaic] > ui-photo-card { --ui-photo-card-height: 0px; }');
  });

  it('row and columns: a snapping swipe row on phones that bleeds to the page edge (logical margins), a grid from 48rem', () => {
    const s = css(UiPhotoGrid);
    expect(s).toContain('grid-auto-columns: min(var(--ui-photo-grid-item), 100%); overflow-x: auto; scroll-snap-type: x mandatory;');
    expect(s).toContain('margin-inline: calc(-1 * var(--ui-page-gutter));');
    expect(s).toContain('[data-variant=columns] { grid-template-columns: repeat(var(--ui-photo-grid-columns), minmax(0, 1fr)); }');
  });

  it('white text over the bottom scrim; zooms only without reduced motion; focus ring on the link', () => {
    const s = css(UiPhotoCard);
    expect(s).toContain('background: var(--ui-scrim-bottom);');
    expect(s).toMatch(/prefers-reduced-motion: no-preference\) \{[^@]*scale\(1\.03\)/);
    expect(s).toContain('.card:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }');
  });

  it('a kicker at the top gets its own band of 65% scrim, layered over the bottom scrim', () => {
    const rule = css(UiPhotoCard).match(/\.card:has\(\.kicker\) \.shade \{([^}]*)\}/);
    expect(rule).not.toBeNull();
    expect(rule![1]).toMatch(/linear-gradient\( ?to bottom, color-mix\(in srgb, var\(--ui-media-scrim\) 65%, transparent\) 0/);
    expect(rule![1]).toContain('var(--ui-scrim-bottom)');
  });
});

@Component({
  imports: [UiPhotoCard, UiPhotoGrid],
  template: `
    <ui-photo-grid variant="columns" [columns]="4" label="Districts">
      <ui-photo-card [layout]="layout()" href="/contact" src="/d.jpg" title="Hithadhoo" description="The largest district" linkLabel="Hithadhoo Town Office" />
    </ui-photo-grid>
  `,
})
class StackedHost {
  layout = signal<'overlay' | 'stacked'>('stacked');
}

describe('ui-photo-card layout="stacked"', () => {
  it('puts the photo on top and the text under it, with the link line, and stays one link', () => {
    const f = TestBed.createComponent(StackedHost);
    f.detectChanges();
    const card = (f.nativeElement as HTMLElement).querySelector('ui-photo-card')!;
    expect(card.getAttribute('data-layout')).toBe('stacked');
    const links = card.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('/contact');
    expect(card.querySelector('.shade')).toBeNull();
    expect(card.querySelector('.more')!.textContent).toBe('Hithadhoo Town Office');
    const s = css(UiPhotoCard);
    expect(s).toContain('[data-layout=stacked] .photo { position: static;');
    // The padded text block stays inside the card (no clipped line ends).
    expect(s).toContain('[data-layout=stacked] .copy { flex: 1; box-sizing: border-box;');
    expect(s).toContain('[data-layout=stacked] .card { flex-direction: column; min-height: 0; background: var(--ui-color-surface); color: var(--ui-color-text);');
  });

  it('keeps the overlay (scrim, no link line) by default', () => {
    const f = TestBed.createComponent(StackedHost);
    f.componentInstance.layout.set('overlay');
    f.detectChanges();
    const card = (f.nativeElement as HTMLElement).querySelector('ui-photo-card')!;
    expect(card.getAttribute('data-layout')).toBe('overlay');
    expect(card.querySelector('.shade')).not.toBeNull();
    expect(card.querySelector('.more')).toBeNull();
  });
});

describe('ui-help-band', () => {
  it('is a section named by its h2, with the text and actions; bridge paints the band into the footer colour', () => {
    const { el } = setup();
    const band = el.querySelector('ui-help-band')!;
    expect(band.classList.contains('bridge')).toBe(true);
    const section = band.querySelector('section')!;
    const h2 = section.querySelector('h2')!;
    expect(section.getAttribute('aria-labelledby')).toBe(h2.id);
    expect(h2.textContent).toBe('Need help?');
    expect(section.querySelector('.actions #help-action')).not.toBeNull();
    expect(css(UiHelpBand)).toContain('var(--ui-help-band-under) 50%');
  });

  it('mirrors the start scrim in RTL', () => {
    const s = css(UiHelpBand);
    expect(s).toContain('background: var(--ui-scrim-start);');
    expect(s).toContain('.shade:dir(rtl)');
    expect(s).toContain('transform: scaleX(-1)');
  });
});

describe('ui-leader-block', () => {
  it('is a figure: quote in a blockquote, name and role in the caption, links below', () => {
    const { el } = setup();
    const fig = el.querySelector('ui-leader-block figure')!;
    expect(fig.querySelector('blockquote')!.textContent!.trim()).toBe('A city that works for everyone.');
    expect(fig.querySelector('figcaption b')!.textContent).toBe('A. Name');
    expect(fig.querySelector('figcaption span')!.textContent).toBe('Mayor');
    expect(fig.querySelector('.links #leader-link')).not.toBeNull();
  });

  it('shows a placeholder with its label until there is a portrait, then the photo with its alt', () => {
    const { f, el } = setup();
    expect(el.querySelector('.placeholder-label')!.textContent).toBe('Photo to come');
    expect(el.querySelector('.portrait img')).toBeNull();
    f.componentInstance.portrait.set('/m.jpg');
    f.detectChanges();
    expect(el.querySelector('.portrait img')!.getAttribute('src')).toBe('/m.jpg');
    expect(el.querySelector('.placeholder-label')).toBeNull();
  });
});

describe('ui-project-card', () => {
  it('shows the tag, title link, stage, a named progress bar and the percentage isolated left-to-right', () => {
    const { el } = setup();
    const card = el.querySelector('ui-project-card')!;
    expect(card.querySelector('.tag')!.textContent).toBe('Hithadhoo');
    expect(card.querySelector('h3 a')!.getAttribute('href')).toBe('/projects/harbour');
    expect(card.querySelector('.stage')!.textContent).toBe('Building');
    expect(card.querySelector('ui-progress-bar')).not.toBeNull();
    const bdi = card.querySelector('.meta bdi')!;
    expect(bdi.getAttribute('dir')).toBe('ltr');
    expect(bdi.textContent).toBe('45%');
    expect(card.querySelector('.meta')!.textContent).toContain('complete');
  });

  it('without href it is a plain article (no link)', () => {
    const { el } = setup((h) => h.projectHref.set(null));
    expect(el.querySelector('ui-project-card a')).toBeNull();
    expect(el.querySelector('ui-project-card h3')!.textContent!.trim()).toBe('Harbour works');
  });

  it('puts the tag as a chip on the photo, and as a coloured line when there is no photo', () => {
    const { el } = setup();
    expect(el.querySelector('ui-project-card .tag')!.classList).toContain('on-photo');
    const s = css(UiProjectCard);
    expect(s).toContain('.tag.on-photo { position: absolute; inset-block-start: var(--ui-space-3); inset-inline-start: var(--ui-space-3);');
    const f = TestBed.createComponent(NoPhotoHost);
    f.detectChanges();
    const tag = (f.nativeElement as HTMLElement).querySelector('.tag')!;
    expect(tag.textContent).toBe('Feydhoo');
    expect(tag.classList).not.toContain('on-photo');
  });
});

@Component({
  imports: [UiProjectCard],
  template: `<ui-project-card title="Drainage" tag="Feydhoo" [progress]="20" />`,
})
class NoPhotoHost {}

@Component({
  imports: [UiPhotoCard, UiProjectCard],
  template: `
    <ui-photo-card href="/news/1" src="/a.jpg" title="Harbour works begin" size="xl" />
    <ui-project-card title="Harbour works" src="/p.jpg" [progress]="45" />
  `,
})
class StandaloneHost {}

describe('ui-photo-card and ui-project-card outside a ui-photo-grid', () => {
  it('take no list role, so there is no list item without a list; inside a grid they are list items', () => {
    const f = TestBed.createComponent(StandaloneHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('ui-photo-card')!.hasAttribute('role')).toBe(false);
    expect(el.querySelector('ui-project-card')!.hasAttribute('role')).toBe(false);
    const { el: inGrid } = setup();
    expect(inGrid.querySelector('ui-photo-grid > ui-photo-card')!.getAttribute('role')).toBe('listitem');
    expect(inGrid.querySelector('ui-photo-grid > ui-project-card')!.getAttribute('role')).toBe('listitem');
  });
});

@Component({
  imports: [UiPhotoCard, UiPhotoGrid],
  template: `
    <ui-photo-grid variant="columns" [columns]="3" label="Beach weddings" [itemWidth]="width()">
      <ui-photo-card title="One" /><ui-photo-card title="Two" /><ui-photo-card title="Three" />
    </ui-photo-grid>
    <ui-photo-grid label="Defaults"><ui-photo-card title="Four" /></ui-photo-grid>
  `,
})
class WidthHost {
  width = signal<string | null | undefined>('44%');
}

describe('ui-photo-grid itemWidth and keyboard', () => {
  const start = () => {
    const f = TestBed.createComponent(WidthHost);
    f.detectChanges();
    const grids = (f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('ui-photo-grid');
    return { f, grid: grids[0], plain: grids[1] };
  };
  const item = (el: HTMLElement) => el.style.getPropertyValue('--ui-photo-grid-item');

  it('takes a percentage or a length; anything else is 72%, as without it', () => {
    const { f, grid, plain } = start();
    expect(item(plain)).toBe('72%');
    expect(item(grid)).toBe('44%');
    for (const [value, expected] of [
      ['160px', '160px'], [' 10rem ', '10rem'], ['.5em', '.5em'], ['62.5%', '62.5%'],
      ['44', '72%'], ['0%', '72%'], ['-20%', '72%'], ['wide', '72%'], ['', '72%'], ['44% 10%', '72%'], [null, '72%'], [undefined, '72%'],
    ] as const) {
      f.componentInstance.width.set(value);
      f.detectChanges();
      expect(item(grid), String(value)).toBe(expected);
    }
  });

  it('leaves room for the focus ring without moving anything, and none of it from 48rem', () => {
    const s = css(UiPhotoGrid);
    expect(s).toContain('margin-block: calc(-1 * var(--ui-space-2)) calc(var(--ui-space-1) - var(--ui-space-2));');
    expect(s).toContain('padding: var(--ui-space-2) var(--ui-page-gutter);');
    expect(s).toMatch(/min-width: 48rem\)[^@]*grid-auto-flow: row; grid-auto-columns: auto; overflow: visible; margin: 0; padding: 0;/);
  });

  it('brings a card reached with the keyboard fully into view, and leaves one that already is, or a click, alone', () => {
    const { grid } = start();
    const rect = (left: number, right: number) => () => ({ left, right }) as DOMRect;
    grid.style.paddingInlineStart = '20px';
    const cards = grid.querySelectorAll<HTMLElement>('ui-photo-card');
    Object.defineProperty(grid, 'clientWidth', { value: 390 });
    Object.defineProperty(grid, 'scrollWidth', { value: 600, configurable: true });
    grid.getBoundingClientRect = rect(0, 390);
    cards[0].getBoundingClientRect = rect(20, 174);
    cards[2].getBoundingClientRect = rect(352, 506);
    const calls: unknown[] = [];
    cards.forEach((c, i) => (c.scrollIntoView = (o) => void calls.push([i, o])));
    const focus = (i: number, keyboard = true) => {
      const button = cards[i].querySelector('button')!;
      button.matches = ((q: string) => q === ':focus-visible' && keyboard) as typeof button.matches;
      button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    };
    focus(0);
    focus(2, false);
    expect(calls).toEqual([]);
    focus(2);
    expect(calls).toEqual([[2, { block: 'nearest', inline: 'start' }]]);
    Object.defineProperty(grid, 'scrollWidth', { value: 390 });
    focus(2);
    expect(calls).toHaveLength(1);
  });
});
