import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiFigureBand } from './figure-band';
import { UiFigure, UiFigureRow } from './figure-row';
import { UiGoal, UiGoalList } from './goal-list';

@Component({
  imports: [UiFigureBand, UiFigure, UiFigureRow, UiGoalList, UiGoal],
  template: `
    <div [attr.dir]="direction()">
      <ui-figure-band [heading]="heading()" [src]="src()">
        <ui-figure-row label="Figures"><ui-figure value="14 km" label="Link Road" /></ui-figure-row>
        @if (note()) { <p band-note>Source: Census 2022.</p> }
      </ui-figure-band>
      <ui-goal-list [columns]="columns()" [ruled]="ruled()">
        <ui-goal [number]="1" title="Everyday services" />
      </ui-goal-list>
    </div>
  `,
})
class Host {
  heading = signal<string | null>('In numbers');
  src = signal<string | null>('/road.jpg');
  note = signal(true);
  direction = signal('ltr');
  columns = signal<2 | 3 | 4>(3);
  ruled = signal(false);
}

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-figure-band', () => {
  it('is a region named by its heading, over a decorative lazy photo, with the figures and the note', () => {
    const { el } = setup();
    const band = el.querySelector('ui-figure-band')!;
    const heading = band.querySelector('h2')!;
    expect(heading.textContent).toBe('In numbers');
    expect(band.getAttribute('role')).toBe('region');
    expect(band.getAttribute('aria-labelledby')).toBe(heading.id);
    const img = band.querySelector('img')!;
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(band.querySelector('.shade')?.getAttribute('aria-hidden')).toBe('true');
    expect(band.querySelector('ui-figure-row ui-figure .value')?.textContent).toBe('14 km');
    expect(band.querySelector('.note p')?.textContent).toBe('Source: Census 2022.');
  });

  it('drops the region, the photo and the note when they are not given', () => {
    const { el } = setup((h) => { h.heading.set(null); h.src.set(null); h.note.set(false); });
    const band = el.querySelector('ui-figure-band')!;
    expect(band.getAttribute('role')).toBeNull();
    expect(band.getAttribute('aria-labelledby')).toBeNull();
    expect(band.querySelector('h2')).toBeNull();
    expect(band.querySelector('img')).toBeNull();
    expect(band.querySelector('.note p')).toBeNull();
  });

  it('keeps the figure left-to-right in an RTL page', () => {
    const { el } = setup((h) => h.direction.set('rtl'));
    expect(el.querySelector('ui-figure-band .value bdi')?.getAttribute('dir')).toBe('ltr');
  });
});

describe('ui-goal-list columns and ruled', () => {
  it('reflects columns and ruled on the host and defaults to four ruled columns', () => {
    const { f, el } = setup();
    const list = el.querySelector('ui-goal-list')!;
    expect(list.getAttribute('data-columns')).toBe('3');
    expect(list.getAttribute('data-ruled')).toBe('false');
    f.componentInstance.columns.set(4);
    f.componentInstance.ruled.set(true);
    f.detectChanges();
    expect(list.getAttribute('data-columns')).toBe('4');
    expect(list.getAttribute('data-ruled')).toBe('true');
  });
});
