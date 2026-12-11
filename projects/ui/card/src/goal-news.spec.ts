import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import Notification01Icon from '@hugeicons/core-free-icons/Notification01Icon';
import { UiGoal, UiGoalList } from './goal-list';
import { UiNewsCard } from './news-card';
import { UiHelpBand } from './help-band';

@Component({
  imports: [UiGoalList, UiGoal, UiNewsCard, UiHelpBand],
  template: `
    <div [attr.dir]="direction()">
      <ui-goal-list [heading]="goalHeading()" [headingLevel]="goalLevel()">
        <ui-goal [number]="1" title="Clean energy" description="More renewable power" [icon]="goalIcon()" />
        <ui-goal [number]="12" title="Good schools" />
      </ui-goal-list>
      <ui-news-card href="/news" title="Harbour works begin" [kicker]="kicker()" [src]="newsSrc()" [alt]="newsAlt()" />
      <ui-help-band heading="Need help?" [eyebrow]="eyebrow()" [layout]="bandLayout()" src="/band.jpg" />
    </div>
  `,
})
class Host {
  goalHeading = signal<string | null>('Eight goals');
  goalLevel = signal<2 | 3 | 4>(3);
  goalIcon = signal<typeof Notification01Icon | null>(null);
  direction = signal('rtl');
  kicker = signal<string | null>('12 March · Works');
  newsSrc = signal<string | null>('/news.jpg');
  newsAlt = signal('');
  eyebrow = signal<string | null>('Support');
  bandLayout = signal<'overlay' | 'split'>('overlay');
}

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-goal-list and ui-goal', () => {
  it('renders the selected heading level and list role', () => {
    const { f, el } = setup();
    expect(el.querySelector('ui-goal-list h3')?.textContent).toBe('Eight goals');
    expect(el.querySelector('.items')?.getAttribute('role')).toBe('list');
    f.componentInstance.goalLevel.set(2);
    f.detectChanges();
    expect(el.querySelector('ui-goal-list h2')).not.toBeNull();
  });

  it('omits a null heading and renders numbered goal details conditionally', () => {
    const { f, el } = setup((h) => { h.goalHeading.set(null); h.goalIcon.set(Notification01Icon); });
    const goals = el.querySelectorAll('ui-goal');
    expect(el.querySelector('ui-goal-list h2, ui-goal-list h3, ui-goal-list h4')).toBeNull();
    expect(goals[0].getAttribute('role')).toBe('listitem');
    expect(goals[0].querySelector('.number')?.textContent).toBe('01');
    expect(goals[1].querySelector('.number')?.textContent).toBe('12');
    expect(goals[0].querySelector('.number bdi')?.getAttribute('dir')).toBe('ltr');
    expect(goals[0].querySelector('.description')).not.toBeNull();
    expect(goals[1].querySelector('.description')).toBeNull();
    expect(goals[0].querySelector('ui-icon-tile')).not.toBeNull();
    expect(goals[1].querySelector('ui-icon-tile')).toBeNull();
  });
});

describe('ui-news-card', () => {
  it('renders a lazy image, kicker and link', () => {
    const { f, el } = setup();
    const card = el.querySelector('ui-news-card')!;
    expect(card.querySelector('a')?.getAttribute('href')).toBe('/news');
    expect(card.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(card.querySelector('img')?.getAttribute('alt')).toBe('');
    f.componentInstance.newsAlt.set('News photo');
    f.detectChanges();
    expect(card.querySelector('img')?.getAttribute('alt')).toBe('News photo');
    expect(card.querySelector('.kicker')?.textContent).toContain('12 March');
  });

  it('omits the image and adds no-thumb when src is absent; alt defaults empty', () => {
    const { el } = setup((h) => { h.newsSrc.set(null); h.kicker.set(null); h.newsAlt.set(''); });
    const card = el.querySelector('ui-news-card')!;
    expect(card.querySelector('a')?.classList.contains('no-thumb')).toBe(true);
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('.kicker')).toBeNull();
  });
});

describe('RTL and ui-help-band additions', () => {
  it('keeps goal numbers LTR and only renders the eyebrow when set', () => {
    const { f, el } = setup();
    expect(el.querySelector('ui-goal .number bdi')?.getAttribute('dir')).toBe('ltr');
    expect(el.querySelector('ui-help-band .eyebrow')?.textContent).toBe('Support');
    f.componentInstance.eyebrow.set(null);
    f.detectChanges();
    expect(el.querySelector('ui-help-band .eyebrow')).toBeNull();
  });
});

describe('ui-help-band layout="split"', () => {
  it('marks the layout on the host (overlay by default) and styles split as a light card with the photo beside the copy', () => {
    const { f, el } = setup();
    const band = el.querySelector('ui-help-band')!;
    expect(band.getAttribute('data-layout')).toBe('overlay');
    f.componentInstance.bandLayout.set('split');
    f.detectChanges();
    expect(band.getAttribute('data-layout')).toBe('split');
    expect(band.querySelector('img.photo')).not.toBeNull();
    const s = ((UiHelpBand as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\[_ng(content|host)-%COMP%\]/g, '').replace(/\s+/g, ' ');
    expect(s).toContain('[data-layout="split"] .card { display: grid;');
    expect(s).toContain('background: var(--ui-color-surface);');
    expect(s).toContain('[data-layout="split"] .shade { display: none; }');
    expect(s).toContain('[data-layout="split"] .heading { color: var(--ui-color-text); }');
    expect(s).toMatch(/min-width: 900px\) \{[^@]*\[data-layout="split"\] \.card \{ grid-template-columns: minmax\(0, 0\.85fr\) minmax\(0, 1fr\)/);
    // The photo never makes the card taller than its copy.
    expect(s).toMatch(/min-width: 900px\) \{[^@]*\[data-layout="split"\] \.photo \{ aspect-ratio: auto; height: 0; min-height: 100%; \}/);
  });

  it('sizes the overlay heading from --ui-help-band-heading-size on wide screens (a theme can make it smaller than h1)', () => {
    const s = ((UiHelpBand as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\[_ng(content|host)-%COMP%\]/g, '').replace(/\s+/g, ' ');
    expect(s).toMatch(/min-width: 900px\) \{[^@]*\.heading \{ font-size: var\(--ui-help-band-heading-size\); \}/);
    expect(s).not.toContain('var(--ui-font-size-h1)');
  });
});
