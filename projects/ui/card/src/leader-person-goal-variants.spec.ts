import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiLeaderBlock } from './leader-block';
import { UiPersonCard } from './person-card';
import { UiGoal, UiGoalList } from './goal-list';
import { UiPhotoCard } from './photo-card';

/** The component's compiled styles without the encapsulation attributes and quotes, so selectors read as written. */
const css = (cmp: unknown) =>
  ((cmp as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(host|content)-%COMP%\]/g, '')
    .replace(/["']/g, '')
    .replace(/\s+/g, ' ');

@Component({
  imports: [UiLeaderBlock, UiPersonCard, UiGoalList, UiGoal, UiPhotoCard],
  template: `
    <ui-leader-block id="lb" quote="A city for everyone." name="A. Name" role="Mayor" [eyebrow]="eyebrow()"
      [heading]="heading()" [headingLevel]="level()" [size]="size()">
      <p>About the mayor.</p>
      <div leader-links><a href="/contact">Contact</a></div>
    </ui-leader-block>
    <ui-person-card id="pc" name="A. Name" role="Councillor · North" place="North office" [layout]="layout()" />
    <ui-goal-list id="gl" [layout]="goalLayout()"><ui-goal [number]="1" title="Employment" /></ui-goal-list>
    <ui-photo-card id="ph" href="/a" title="Beach" [size]="photoSize()" />
  `,
})
class Host {
  eyebrow = signal<string | null>('Our vision');
  heading = signal<'eyebrow' | 'name' | null>(null);
  level = signal<2 | 3 | 4>(2);
  size = signal<'default' | 'compact' | 'small'>('default');
  layout = signal<'card' | 'row'>('card');
  goalLayout = signal<'stacked' | 'inline'>('stacked');
  photoSize = signal<'md' | 'tall'>('md');
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  return { f, h: f.componentInstance, q: (s: string) => el.querySelector(s) as HTMLElement | null };
}

describe('ui-leader-block eyebrow, heading and size', () => {
  it('shows the eyebrow first in the text column and projected text after the quote', () => {
    const { q } = setup();
    const copy = q('#lb .copy')!;
    expect(copy.firstElementChild?.className).toContain('eyebrow');
    expect(copy.firstElementChild?.tagName).toBe('P');
    expect(q('#lb .text p')?.textContent).toBe('About the mayor.');
    // Name under the quote by default.
    const order = [...copy.children].map((c) => c.className.split(' ')[0]);
    expect(order.indexOf('quote')).toBeLessThan(order.indexOf('who'));
  });

  it('makes the eyebrow the heading at the given level', () => {
    const { f, h, q } = setup();
    h.heading.set('eyebrow');
    h.level.set(3);
    f.detectChanges();
    expect(q('#lb h3.eyebrow')?.textContent).toBe('Our vision');
    expect(q('#lb .name-heading')).toBeNull();
  });

  it('with heading="name" sets the name as the heading above the quote', () => {
    const { f, h, q } = setup();
    h.heading.set('name');
    f.detectChanges();
    expect(q('#lb h2.name-heading')?.textContent).toBe('A. Name');
    const copy = q('#lb .copy')!;
    const kids = [...copy.children];
    expect(kids.indexOf(q('#lb .who.named')!)).toBeLessThan(kids.indexOf(q('#lb .quote')!));
    expect(copy.querySelectorAll('.who').length).toBe(1);
    expect(q('ui-leader-block')!.getAttribute('data-heading')).toBe('name');
  });

  it('reflects the size and carries compact and small layouts', () => {
    const { f, h, q } = setup();
    h.size.set('compact');
    f.detectChanges();
    expect(q('ui-leader-block')!.getAttribute('data-size')).toBe('compact');
    const styles = css(UiLeaderBlock);
    expect(styles).toMatch(/data-size=compact\]\s*\.leader\s*\{[^}]*grid-template-columns: 220px/);
    expect(styles).toMatch(/data-size=compact\]\s*\.leader\s*\{[^}]*grid-template-areas/);
    expect(styles).toMatch(/data-size=small\]\s*\.leader\s*\{[^}]*grid-template-columns: 150px/);
  });
});

describe('ui-person-card layout="row"', () => {
  it('reflects the layout and keeps the name, role and place', () => {
    const { f, h, q } = setup();
    expect(q('ui-person-card')!.getAttribute('data-layout')).toBe('card');
    h.layout.set('row');
    f.detectChanges();
    expect(q('ui-person-card')!.getAttribute('data-layout')).toBe('row');
    expect(q('#pc .name')?.textContent).toBe('A. Name');
    expect(q('#pc .place')?.textContent?.trim()).toBe('North office');
    expect(css(UiPersonCard)).toMatch(/data-layout=row\]\s*\.card\s*\{[^}]*flex-direction: row/);
    expect(css(UiPersonCard)).toMatch(/data-layout=row\]\s*\.portrait\s*\{[^}]*border-radius: 50%/);
  });
});

describe('ui-goal-list layout="inline"', () => {
  it('reflects the layout and puts the number beside the title', () => {
    const { f, h, q } = setup();
    h.goalLayout.set('inline');
    f.detectChanges();
    expect(q('ui-goal-list')!.getAttribute('data-layout')).toBe('inline');
    expect(q('#gl .goal-text .number')?.textContent).toBe('01');
    expect(css(UiGoalList)).toMatch(/data-layout=inline\][^{]*ui-goal > \.goal-text\s*\{[^}]*grid-template-columns: 2em/);
    expect(css(UiGoalList)).toMatch(/data-layout=inline\][^{]*ui-goal\s*\{[^}]*border-block-start: 1px solid/);
  });
});

describe('ui-photo-card size="tall"', () => {
  it('is a 4:5 portrait card', () => {
    const { f, h, q } = setup();
    h.photoSize.set('tall');
    f.detectChanges();
    expect(q('ui-photo-card')!.getAttribute('data-size')).toBe('tall');
    expect(css(UiPhotoCard)).toMatch(/data-size=tall\]\s*\.card\s*\{[^}]*aspect-ratio: 4 \/ 5/);
  });
});
