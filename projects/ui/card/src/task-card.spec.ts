import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import Ticket01Icon from '@hugeicons/core-free-icons/Ticket01Icon';
import { UiIconTile } from './icon-tile';
import { UiTaskCard, UiTaskGrid } from './task-card';
import { UiFigure, UiFigureRow } from './figure-row';
import { UiButton } from '../../button/src/button';

@Component({
  imports: [UiTaskCard, UiTaskGrid, UiFigure, UiFigureRow, UiIconTile, UiButton],
  template: `
    <ui-task-grid [variant]="variant()" [columns]="3" label="Popular tasks">
      <ui-task-card [layout]="layout()" href="/pay" [icon]="icon" title="Pay a bill" description="Rent, fees and fines" tone="danger" />
      <ui-task-card [layout]="layout()" href="/apply" [icon]="icon" title="Apply for a permit" />
    </ui-task-grid>
    <ui-figure-row label="At a glance">
      <ui-figure [icon]="icon" value="1,200" label="Requests a month" />
      <ui-figure value="12%" label="Online" />
    </ui-figure-row>
    <ui-icon-tile id="tile" [icon]="icon" tone="portal" appearance="soft" size="lg" />
    <ui-button id="pill" shape="pill" variant="outline">Mayor</ui-button>
  `,
})
class Host {
  icon = Ticket01Icon;
  variant = signal<'ruled' | 'cards' | 'card-rows'>('ruled');
  layout = signal<'row' | 'tile' | 'card'>('row');
}

@Component({
  imports: [UiTaskCard, UiTaskGrid],
  template: `<ui-task-grid [columns]="2"><ui-task-card href="/a" [icon]="icon" title="A" /><ui-task-card href="/b" [icon]="icon" title="B" /></ui-task-grid>`,
})
class TwoColumnHost {
  icon = Ticket01Icon;
}

const css = (c: unknown) =>
  ((c as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ');

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-task-card and ui-task-grid', () => {
  it('is a named list of list items, each card one link named by its title', () => {
    const { el } = setup();
    const grid = el.querySelector('ui-task-grid')!;
    expect(grid.getAttribute('role')).toBe('list');
    expect(grid.getAttribute('aria-label')).toBe('Popular tasks');
    const cards = el.querySelectorAll('ui-task-card');
    expect([...cards].every((c) => c.getAttribute('role') === 'listitem')).toBe(true);
    const links = el.querySelectorAll('ui-task-card a');
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('/pay');
    // Named by the title alone; the description describes it.
    const title = links[0].querySelector('.title')!;
    const desc = links[0].querySelector('.desc')!;
    expect(links[0].getAttribute('aria-labelledby')).toBe(title.id);
    expect(title.textContent).toBe('Pay a bill');
    expect(links[0].getAttribute('aria-describedby')).toBe(desc.id);
    expect(links[1].getAttribute('aria-describedby')).toBeNull();
    expect(links[0].querySelector('ui-icon-tile')!.getAttribute('aria-hidden')).toBe('true');
    expect(links[0].querySelector('.go')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('row layout shows the description; tile layout drops it and uses the large icon tile', () => {
    const { f, el } = setup();
    expect(el.querySelector('.desc')!.textContent).toBe('Rent, fees and fines');
    f.componentInstance.layout.set('tile');
    f.componentInstance.variant.set('cards');
    f.detectChanges();
    expect(el.querySelector('.desc')).toBeNull();
    expect(el.querySelector('ui-task-card')!.getAttribute('data-layout')).toBe('tile');
    expect(el.querySelector('ui-task-card ui-icon-tile')!.getAttribute('data-size')).toBe('lg');
    expect(el.querySelector('ui-task-grid')!.getAttribute('data-variant')).toBe('cards');
  });

  it('card layout: one row on its own card, title only, medium icon, round tile arrow, lifting like a tile', () => {
    const { f, el } = setup((h) => { h.layout.set('card'); h.variant.set('card-rows'); });
    const card = el.querySelector('ui-task-card')!;
    expect(card.getAttribute('data-layout')).toBe('card');
    expect(card.getAttribute('role')).toBe('listitem');
    expect(el.querySelector('.desc')).toBeNull();
    expect(card.querySelector('a')!.getAttribute('aria-describedby')).toBeNull();
    expect(card.querySelector('ui-icon-tile')!.getAttribute('data-size')).toBe('md');
    // The prototype's task panel: the icon sits on its tone's soft fill (row and tile keep the outline).
    expect(card.querySelector('ui-icon-tile')!.getAttribute('data-appearance')).toBe('soft');
    expect(card.querySelector('ui-icon-tile')!.getAttribute('data-tone')).toBe('danger');
    expect(el.querySelector('ui-task-grid')!.getAttribute('data-variant')).toBe('card-rows');
    const s = css(UiTaskCard);
    expect(s).toContain('[data-layout="card"] .card { gap: var(--ui-space-3); padding: var(--ui-space-3) var(--ui-space-4); background: var(--ui-color-surface);');
    expect(s).toMatch(/prefers-reduced-motion: no-preference\) \{[^@]*\[data-layout="card"\] \.card:hover \{ transform: translateY\(-2px\)/);
    f.componentInstance.layout.set('row');
    f.detectChanges();
    expect(el.querySelector('.desc')).not.toBeNull();
    expect(el.querySelector('ui-task-card ui-icon-tile')!.getAttribute('data-appearance')).toBe('outline');
  });

  it('mirrors the arrow in RTL, shows focus on the link, and lifts only without reduced motion', () => {
    const s = css(UiTaskCard);
    expect(s).toContain('.arrow:dir(rtl)');
    expect(s).toContain('transform: scaleX(-1)');
    expect(s).toContain('.card:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }');
    expect(s).toMatch(/prefers-reduced-motion: no-preference\) \{[^@]*translateY\(-2px\)/);
    expect(s).not.toMatch(/\b(left|right):/);
  });

  it('grid columns: card-rows 1 / 2 / 3', () => {
    const s = css(UiTaskGrid);
    expect(s).toContain('[data-variant="card-rows"] { grid-template-columns: minmax(0, 1fr);');
    expect(s).toMatch(/min-width: 600px\) \{ \[data-variant="card-rows"\] \{ grid-template-columns: repeat\(2/);
    expect(s).toMatch(/min-width: 1100px\) \{ \[data-variant="card-rows"\] \{ grid-template-columns: repeat\(3/);
  });

  it('grid columns: ruled 2 from 768px, the hairlines drawn on every cell (collapsed by the -1px margins)', () => {
    const s = css(UiTaskGrid);
    expect(s).toMatch(/min-width: 768px\) \{ \[data-variant="ruled"\]\[data-columns="2"\] \{ grid-template-columns: repeat\(2, 1fr\); \}/);
    expect(s).toMatch(/\[data-variant="ruled"\]\[data-columns="2"\] > ui-task-card \{[^}]*border-inline-start: 1px solid var\(--ui-color-border\);[^}]*margin-inline-start: -1px;/);
    const f = TestBed.createComponent(TwoColumnHost);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('ui-task-grid')!.getAttribute('data-columns')).toBe('2');
  });

  it('grid columns: ruled 3 from 1100px; cards 2 / 3 / 6', () => {
    const s = css(UiTaskGrid);
    expect(s).toContain('[data-variant="ruled"][data-columns="3"] { grid-template-columns: repeat(3, 1fr); }');
    expect(s).toContain('[data-variant="cards"] { grid-template-columns: repeat(2, minmax(0, 1fr));');
    expect(s).toMatch(/min-width: 600px\) \{ \[data-variant="cards"\] \{ grid-template-columns: repeat\(3/);
    expect(s).toMatch(/min-width: 1100px\) \{ \[data-variant="cards"\] \{ grid-template-columns: repeat\(6/);
  });
});

describe('ui-icon-tile', () => {
  it('is decorative and carries size, tone and appearance; portal tone reads --ui-portal-color', () => {
    const { el } = setup();
    const tile = el.querySelector('#tile')!;
    expect(tile.getAttribute('aria-hidden')).toBe('true');
    expect(tile.getAttribute('data-size')).toBe('lg');
    expect(tile.getAttribute('data-tone')).toBe('portal');
    expect(tile.getAttribute('data-appearance')).toBe('soft');
    expect(css(UiIconTile)).toContain('[data-tone="portal"] { --ui-icon-tile-color: var(--ui-portal-color); }');
  });
});

describe('ui-figure-row', () => {
  it('lists figures with the number isolated left-to-right (Dhivehi pages keep "1,200" as is)', () => {
    const { el } = setup();
    const row = el.querySelector('ui-figure-row')!;
    expect(row.getAttribute('role')).toBe('list');
    expect(row.getAttribute('aria-label')).toBe('At a glance');
    const figures = el.querySelectorAll('ui-figure');
    expect(figures[0].getAttribute('role')).toBe('listitem');
    const bdi = figures[0].querySelector('bdi')!;
    expect(bdi.getAttribute('dir')).toBe('ltr');
    expect(bdi.textContent).toBe('1,200');
    expect(figures[1].querySelector('ui-icon-tile')).toBeNull();
    expect(css(UiFigureRow)).toMatch(/min-width: 900px\) \{ \{? ?grid-template-columns: repeat\(6/);
  });
});

describe('ui-button shape="pill"', () => {
  it('is fully rounded whatever the theme radius', () => {
    const { el } = setup();
    expect(el.querySelector('#pill .ui-btn')!.classList.contains('pill')).toBe(true);
    expect(css(UiButton)).toContain('.ui-btn.pill, .ui-btn.pill.no-radius { border-radius: var(--ui-radius-pill); }');
  });
});
