import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiScrubber, type UiScrubberLane } from './scrubber';
import { UiSequencer, type UiSequencerRangeChange, type UiSequencerRow } from './sequencer';

/**
 * Bars-only timelines are driven by a finger, so these tests send TOUCH events — the stream a phone
 * delivers for a tap, a hold or a swipe. jsdom lays nothing out: every rect is 0, which makes one
 * pixel one timeline unit here.
 */
function touch(type: string, points: { id?: number; x: number; y: number }[]): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const list = points.map((p) => ({ identifier: p.id ?? 1, clientX: p.x, clientY: p.y }));
  Object.defineProperty(event, 'touches', { value: type === 'touchend' || type === 'touchcancel' ? [] : list });
  Object.defineProperty(event, 'changedTouches', { value: list });
  Object.defineProperty(event, 'timeStamp', { value: performance.now() });
  return event;
}

@Component({
  imports: [UiSequencer],
  template: `
    <ui-sequencer [rows]="rows()" [length]="1000" [showLabels]="labels()" [end]="600" [(selectedRowId)]="selected"
      (rangeChange)="ranges.push($event)" (rowReorder)="reorders.push($event)" />
  `,
})
class SequencerHost {
  readonly labels = signal(false);
  readonly selected = signal<string | null>(null);
  readonly rows = signal<UiSequencerRow[]>([
    { id: 'a', label: 'Title', start: 100, end: 400 },
    { id: 'b', label: 'Photo', start: 200, end: 500, fixed: true },
  ]);
  readonly ranges: UiSequencerRangeChange[] = [];
  readonly reorders: { rowId: string; toIndex: number }[] = [];
}

describe('UiSequencer, bars only', () => {
  let fixture: ComponentFixture<SequencerHost>;
  let host: SequencerHost;
  const q = (sel: string) => fixture.nativeElement.querySelector(sel) as HTMLElement | null;
  const bar = (id: string) => q(`.bar[data-row="${id}"]`)!;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [SequencerHost] }).compileComponents();
    fixture = TestBed.createComponent(SequencerHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  it('draws no label column, and shades what comes after the end', () => {
    expect(q('.label')).toBeNull();
    expect(q('.corner')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.bar').length).toBe(2);
    expect(q('.beyond')).not.toBeNull();
    host.labels.set(true);
    fixture.detectChanges();
    expect(q('.label')).not.toBeNull();
  });

  it('a tap selects the bar and shows its name for a moment', () => {
    bar('a').dispatchEvent(touch('touchstart', [{ x: 10, y: 10 }]));
    bar('a').dispatchEvent(touch('touchend', [{ x: 10, y: 10 }]));
    fixture.detectChanges();
    expect(host.selected()).toBe('a');
    expect(q('.tip')?.textContent).toContain('Title');
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(q('.tip')).toBeNull();
  });

  it('the name appears where the bar was tapped, turned inward near the edges', () => {
    const rect = (left: number, width: number) => () => ({ left, right: left + width, width, top: 0, bottom: 100, height: 100, x: left, y: 0, toJSON: () => ({}) });
    const scroller = q('.scroller')!;
    scroller.getBoundingClientRect = rect(0, 400) as never;
    (scroller.firstElementChild as HTMLElement).getBoundingClientRect = rect(-300, 1600) as never; // zoomed in, scrolled along
    const tapAt = (x: number) => {
      bar('a').dispatchEvent(touch('touchstart', [{ x, y: 10 }]));
      bar('a').dispatchEvent(touch('touchend', [{ x, y: 10 }]));
      fixture.detectChanges();
      return q('.tip')!;
    };
    let tip = tapAt(200);
    expect(tip.style.left).toBe('500px');
    expect(tip.classList.contains('from-left') || tip.classList.contains('from-right')).toBe(false);
    tip = tapAt(30);
    expect(tip.style.left).toBe('330px');
    expect(tip.classList.contains('from-left')).toBe(true);
    tip = tapAt(390);
    expect(tip.classList.contains('from-right')).toBe(true);
  });

  it('holding a bar lifts it; then it follows the finger along the timeline', () => {
    // A 1000px-wide ruler: one pixel is one unit, and snapping reaches 6 units rather than the whole timeline.
    q('.ruler .track')!.getBoundingClientRect = () => ({ left: 0, right: 1000, width: 1000, top: 0, bottom: 30, height: 30, x: 0, y: 0, toJSON: () => ({}) });
    bar('a').dispatchEvent(touch('touchstart', [{ x: 10, y: 10 }]));
    vi.advanceTimersByTime(500);
    fixture.detectChanges();
    expect(q('.bar.lifted')).toBe(bar('a'));

    const move = touch('touchmove', [{ x: 60, y: 10 }]);
    bar('a').dispatchEvent(move);
    expect(move.defaultPrevented).toBe(true);
    bar('a').dispatchEvent(touch('touchend', [{ x: 60, y: 10 }]));
    fixture.detectChanges();

    expect(host.ranges.at(-1)).toEqual({ rowId: 'a', start: 150, end: 450, final: true });
    expect(q('.bar.lifted')).toBeNull();
    expect(q('.tip')).toBeNull();
  });

  it('a swipe that starts moving before the hold is a scroll: nothing lifts or moves', () => {
    bar('a').dispatchEvent(touch('touchstart', [{ x: 10, y: 10 }]));
    const move = touch('touchmove', [{ x: 60, y: 30 }]);
    bar('a').dispatchEvent(move);
    vi.advanceTimersByTime(500);
    bar('a').dispatchEvent(touch('touchend', [{ x: 60, y: 30 }]));
    fixture.detectChanges();
    expect(move.defaultPrevented).toBe(false);
    expect(q('.bar.lifted')).toBeNull();
    expect(host.ranges).toEqual([]);
    expect(q('.tip')).toBeNull();
  });

  it('the name bubble keeps its hide and lock buttons on a phone layout', async () => {
    fixture.debugElement.children[0].componentInstance; // host sequencer
    const seq = fixture.nativeElement.querySelector('ui-sequencer') as HTMLElement;
    seq.classList.add('compact');
    bar('a').dispatchEvent(touch('touchstart', [{ x: 10, y: 10 }]));
    bar('a').dispatchEvent(touch('touchend', [{ x: 10, y: 10 }]));
    fixture.detectChanges();
    expect(q('.tip .toggle.lock')).not.toBeNull();
    expect(getComputedStyle(q('.tip .toggle.lock')!).display).not.toBe('none');
  });

  it('a tap on a keyframe diamond shows the name too', () => {
    host.rows.update((rows) => [{ ...rows[0], keyframes: [{ id: 'k0', at: 0 }] }, rows[1]]);
    fixture.detectChanges();
    const diamond = q('.diamond')!;
    diamond.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 3, pointerType: 'touch', clientX: 5, clientY: 5 }));
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 3, pointerType: 'touch', clientX: 5, clientY: 5 }));
    fixture.detectChanges();
    expect(host.selected()).toBe('a');
    expect(q('.tip')?.textContent).toContain('Title');
  });

  it('a fixed-length bar has no edges to trim', () => {
    expect(bar('a').querySelectorAll('.edge').length).toBe(2);
    expect(bar('b').querySelectorAll('.edge').length).toBe(0);
  });
});

@Component({
  imports: [UiScrubber],
  template: `<ui-scrubber [length]="2000" [lanes]="lanes()" [end]="1500" [(value)]="value" (longPress)="presses = presses + 1" />`,
})
class ScrubberHost {
  readonly value = signal(300);
  readonly lanes = signal<UiScrubberLane[]>([{ start: 0, end: 400 }, { start: 200, end: 900, selected: true }]);
  presses = 0;
}

describe('UiScrubber lanes and long press', () => {
  // jsdom has no ResizeObserver; the strip only uses it to learn its width.
  globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as unknown as typeof ResizeObserver;

  let fixture: ComponentFixture<ScrubberHost>;
  let host: ScrubberHost;
  const strip = () => fixture.nativeElement.querySelector('ui-scrubber') as HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [ScrubberHost] }).compileComponents();
    fixture = TestBed.createComponent(ScrubberHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  it('packs lanes that overlap into separate rows, and ones that do not into one', () => {
    const tops = () => Array.from(strip().querySelectorAll<HTMLElement>('.lane')).map((l) => l.style.top);
    expect(tops()[0]).not.toBe(tops()[1]);
    host.lanes.set([{ start: 0, end: 400 }, { start: 500, end: 900 }]);
    fixture.detectChanges();
    expect(tops()[0]).toBe(tops()[1]);
  });

  it('draws a line per lane and shades past the end', () => {
    expect(strip().querySelectorAll('.lane').length).toBe(2);
    expect(strip().querySelector('.lane.selected')).not.toBeNull();
    expect(strip().querySelector('.beyond')).not.toBeNull();
  });

  it('holding still is a long press, and the playhead stays where it was', () => {
    strip().dispatchEvent(touch('touchstart', [{ x: 100, y: 10 }]));
    strip().dispatchEvent(touch('touchmove', [{ x: 103, y: 11 }]));
    vi.advanceTimersByTime(600);
    strip().dispatchEvent(touch('touchend', [{ x: 103, y: 11 }]));
    expect(host.presses).toBe(1);
    expect(host.value()).toBe(300);
  });

  it('a drag scrubs and never counts as a long press', () => {
    strip().dispatchEvent(touch('touchstart', [{ x: 100, y: 10 }]));
    strip().dispatchEvent(touch('touchmove', [{ x: 60, y: 10 }]));
    vi.advanceTimersByTime(600);
    strip().dispatchEvent(touch('touchend', [{ x: 60, y: 10 }]));
    expect(host.presses).toBe(0);
    expect(host.value()).not.toBe(300);
  });
});

@Component({
  imports: [UiSequencer],
  template: `<ui-sequencer [rows]="[]" [length]="1000" [end]="600" [endDraggable]="true" (endChange)="ends.push($event)" />`,
})
class EndHost {
  readonly ends: { end: number; final: boolean }[] = [];
}

function pointer(type: string, x: number): Event {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 5, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: 7 });
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  return event;
}

describe('UiSequencer, a draggable end', () => {
  it('reports the end as it is dragged — past the timeline too — and once more when let go', async () => {
    await TestBed.configureTestingModule({ imports: [EndHost] }).compileComponents();
    const fixture = TestBed.createComponent(EndHost);
    fixture.detectChanges();
    const handle = fixture.nativeElement.querySelector('.end-handle') as HTMLElement;
    expect(handle).not.toBeNull();
    expect(handle.getAttribute('aria-valuenow')).toBe('600');
    handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 150));
    window.dispatchEvent(pointer('pointermove', 900));
    window.dispatchEvent(pointer('pointerup', 900));
    const ends = fixture.componentInstance.ends;
    expect(ends.at(-1)!.final).toBe(true);
    expect(ends.at(-1)!.end).toBeGreaterThan(1000);
    expect(ends.some((e) => !e.final)).toBe(true);
  });

  it('moves with the arrow keys, and is absent unless asked for', async () => {
    await TestBed.configureTestingModule({ imports: [EndHost] }).compileComponents();
    const fixture = TestBed.createComponent(EndHost);
    fixture.detectChanges();
    const handle = fixture.nativeElement.querySelector('.end-handle') as HTMLElement;
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(fixture.componentInstance.ends.at(-1)).toEqual({ end: 610, final: true });

    const plain = TestBed.createComponent(SequencerHost);
    plain.detectChanges();
    expect(plain.nativeElement.querySelector('.end-handle')).toBeNull();
  });
});

@Component({
  imports: [UiSequencer],
  template: `<ui-sequencer [rows]="rows" [length]="100" [rowHeight]="rowHeight()" />`,
})
class RowHeightHost {
  readonly rowHeight = signal(18);
  readonly rows: UiSequencerRow[] = [{ id: 'a', label: 'Title', start: 10, end: 40, keyframes: [{ id: 'k', at: 0.5 }] }];
}

describe('UiSequencer target sizes', () => {
  it('never makes a row shorter than 25px, so a bar (its lane less the 1px divider) is a 24px target', () => {
    const fixture = TestBed.createComponent(RowHeightHost);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('ui-sequencer') as HTMLElement;
    expect(el.style.getPropertyValue('--row-h')).toBe('25px');
    fixture.componentInstance.rowHeight.set(40);
    fixture.detectChanges();
    expect(el.style.getPropertyValue('--row-h')).toBe('40px');
  });

  it('draws the keyframe diamond inside its own box, so the focusable target is not the small rotated shape', () => {
    const fixture = TestBed.createComponent(RowHeightHost);
    fixture.detectChanges();
    const diamond = fixture.nativeElement.querySelector('.diamond') as HTMLElement;
    expect(diamond).not.toBeNull();
    expect(diamond.children.length).toBe(0);
    // The 24px box is unrotated; the 10px diamond is its ::before.
    const d = getComputedStyle(diamond);
    expect(d.width).toBe('24px');
    expect(d.height).toBe('24px');
    expect(d.rotate === '' || d.rotate === 'none').toBe(true);
    // The bar's box fills the lane height; its visible shape is inset by ::before.
    const bar = getComputedStyle(fixture.nativeElement.querySelector('.bar') as HTMLElement);
    expect(bar.top).toBe('0px');
    expect(bar.bottom).toBe('0px');
  });
});

@Component({
  imports: [UiSequencer],
  template: `<ui-sequencer [rows]="[]" [length]="1000" [markers]="markers" [end]="520" [endDraggable]="true" />`,
})
class RulerHost {
  readonly markers = [{ at: 0, label: 'Screen 1' }, { at: 50, label: 'Screen 2' }, { at: 500, label: 'Gallery' }];
}

describe('UiSequencer, ruler labels', () => {
  it('shows a number where a name does not fit, and moves a name past the End grip sitting on it', async () => {
    await TestBed.configureTestingModule({ imports: [RulerHost] }).compileComponents();
    const fixture = TestBed.createComponent(RulerHost);
    fixture.detectChanges();
    const seq = fixture.debugElement.children[0].componentInstance as UiSequencer;
    // jsdom has no layout: a 1000px ruler makes one unit one pixel.
    (seq as unknown as { rulerWidth: { set(v: number): void } }).rulerWidth.set(1000);
    fixture.detectChanges();
    const labels = Array.from(fixture.nativeElement.querySelectorAll('.marker')).map((m) => (m as HTMLElement).querySelector('.mlabel')?.textContent?.trim() ?? null);
    // 50px holds "1" but not "Screen 1"; the End at 520 sits on "Gallery" (from 504), so it moves past the grip.
    expect(labels).toEqual(['1', 'Screen 2', 'Gallery']);
    const gallery = fixture.nativeElement.querySelectorAll('.marker')[2].querySelector('.mlabel') as HTMLElement;
    expect(gallery.style.left).toBe(`${4 + 20 + 10 - 4}px`); // the grip's centre 20px in, its half-width plus a gap

  });
});

/** jsdom has no layout, so the rule is checked in the component's own styles (measured in a browser too). */
describe('UiSequencer, height', () => {
  it('its lanes fill the timeline, so the shading past the end reaches the bottom with few rows', () => {
    const styles = ((UiSequencer as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    const grid = styles.match(/\.grid\[[^\]]*\]\s*\{([^}]*)\}|\.grid\s*\{([^}]*)\}/);
    expect(grid).not.toBeNull();
    expect((grid![1] ?? grid![2]).replace(/\s/g, '')).toContain('min-height:100%');
  });
});

@Component({
  imports: [UiSequencer],
  template: `
    <ui-sequencer [rows]="rows()" [length]="1000" [showLabels]="labels()" [end]="600" [rowHeight]="40" [thumbnails]="pictures()"
      [(selectedRowId)]="selected" [(playhead)]="playhead" (rowToggle)="toggled.push($event)" />
  `,
})
class OpenTimelineHost {
  readonly labels = signal(true);
  readonly selected = signal<string | null>('r9');
  readonly playhead = signal(0);
  readonly pictures = signal<(string | null)[]>([]);
  readonly rows = signal<UiSequencerRow[]>([
    { id: 'g', label: 'Hero', start: 0, end: 1000, expandable: true, quiet: true },
    ...Array.from({ length: 12 }, (_, i) => ({ id: `r${i}`, label: `Row ${i}`, start: 0, end: 500 })),
  ]);
  readonly toggled: string[] = [];
}

describe('UiSequencer, the open timeline', () => {
  let fixture: ComponentFixture<OpenTimelineHost>;
  let host: OpenTimelineHost;
  let scrolls: ScrollToOptions[];
  let reduce = false;
  const q = (sel: string) => fixture.nativeElement.querySelector(sel) as HTMLElement | null;
  const height = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight')!;
  const scrollTo = Element.prototype.scrollTo;

  beforeEach(async () => {
    scrolls = [];
    // Specs share one page: motion is what this one says, whatever another left behind.
    reduce = false;
    vi.stubGlobal('matchMedia', (media: string) => ({ matches: reduce && media.includes('reduce'), media, addEventListener() {}, removeEventListener() {} }));
    // 200 to see: a 40px ruler and four rows.
    Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => 200 });
    Element.prototype.scrollTo = function (this: Element, o?: ScrollToOptions | number) {
      scrolls.push(o as ScrollToOptions);
      this.scrollTop = (o as ScrollToOptions).top!;
    } as typeof scrollTo;
    await TestBed.configureTestingModule({ imports: [OpenTimelineHost] }).compileComponents();
    fixture = TestBed.createComponent(OpenTimelineHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(() => {
    Object.defineProperty(Element.prototype, 'clientHeight', height);
    Element.prototype.scrollTo = scrollTo;
    vi.unstubAllGlobals();
  });

  it('brings the selected row to the nearest edge: at once on opening, gently after, and not for one picked in it', () => {
    // r9 is row 10: its foot (440) lies 160 under the ruler's.
    expect(scrolls).toEqual([{ top: 280, behavior: 'instant' }]);
    host.selected.set('g');
    fixture.detectChanges();
    expect(scrolls.at(-1)).toEqual({ top: 0, behavior: 'smooth' });
    host.selected.set('r1');
    fixture.detectChanges();
    expect(scrolls.length).toBe(2);
    q('.bar[data-row="r11"]')!.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(host.selected()).toBe('r11');
    expect(scrolls.length).toBe(2);
    // Moving it to another place in the list isn't choosing it.
    host.rows.update((rows) => [...rows].reverse());
    fixture.detectChanges();
    expect(scrolls.length).toBe(2);
  });

  it('a row chosen from outside comes at once under reduced motion', () => {
    reduce = true;
    host.selected.set('g');
    fixture.detectChanges();
    expect(scrolls.at(-1)).toEqual({ top: 0, behavior: 'instant' });
  });

  it('a click on an empty place in a lane moves the playhead there; one on a bar does not', () => {
    const press = (el: Element, x: number) => el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: x }));
    const ruler = q('.ruler')!;
    ruler.getBoundingClientRect = () => ({ left: 0, width: 1000, right: 1000, top: 0, bottom: 40, height: 40, x: 0, y: 0 }) as DOMRect;
    press(q('.bar[data-row="r1"]')!, 300);
    expect(host.playhead()).toBe(0);
    press(q('.lane .track')!, 700);
    expect(host.playhead()).toBeGreaterThan(600);
  });

  it('what is in the lanes scrolls under the ruler and the names', () => {
    const css = ((UiSequencer as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    const z = (sel: string) => Math.max(...[...css.matchAll(new RegExp(`(?:^|[},])\\s*${sel}[^{},]*\\{[^}]*z-index:\\s*(\\d+)`, 'gm'))].map((m) => +m[1]));
    const lanes = Math.max(z('\\.diamond'), z('\\.edge'), z('\\.fold'), z('\\.beyond'));
    expect(lanes).toBeGreaterThan(0);
    expect(z('\\.ruler')).toBeGreaterThan(lanes);
    expect(z('\\.label')).toBeGreaterThan(lanes);
    expect(z('\\.corner')).toBeGreaterThan(z('\\.ruler'));
  });

  // Which of them a press reaches is measured in a real browser (audit:editor).
  it('an edge comes after the keyframes, with a grip over them, and knows when one sits on it', () => {
    host.rows.set([{ id: 'm', label: 'Marked', start: 10, end: 50, keyframes: [{ id: 'k', at: 0 }, { id: 'j', at: 0.9 }] }]);
    fixture.detectChanges();
    const bar = q('.bar[data-row="m"]')!;
    const order = [...bar.querySelectorAll('.diamond, .edge')].map((e) => e.classList[0]);
    expect(order).toEqual(['diamond', 'diamond', 'edge', 'edge']);
    expect(bar.querySelector('.edge.start')!.classList).toContain('marked');
    expect(bar.querySelector('.edge.end')!.classList).not.toContain('marked');
    const css = ((UiSequencer as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/\.edge[^{},]*::after\s*\{[^}]*z-index:\s*3/);
  });

  it('waits for a row that is folded away', () => {
    host.selected.set('child');
    fixture.detectChanges();
    expect(scrolls.length).toBe(1);
    host.rows.update((rows) => [{ id: 'child', label: 'Child', start: 0, end: 10 }, ...rows]);
    fixture.detectChanges();
    expect(scrolls.at(-1)?.top).toBe(0);
  });

  it('draws one film under the ruler, a placeholder for a picture that is not there, and makes room for it', () => {
    expect(q('.film')).toBeNull();
    host.pictures.set(['a.png', null, 'b.png']);
    fixture.detectChanges();
    expect(q('.ruler .film')!.querySelectorAll('.picture').length).toBe(3);
    expect(q('.film')!.querySelectorAll('img').length).toBe(2);
    expect(q('ui-sequencer')!.style.getPropertyValue('--ruler-h')).toBe('80px');
    // Less room under it: the rows are brought into view under the film.
    host.selected.set('r5');
    fixture.detectChanges();
    host.selected.set('r11');
    fixture.detectChanges();
    expect(scrolls.at(-1)?.top).toBe(13 * 40 - 120);
  });

  it('folds a group from its label, and from its bar without labels', () => {
    let fold = q('button.fold')!;
    expect(fixture.nativeElement.querySelectorAll('button.fold').length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.fold-space').length).toBe(12);
    expect(fold.closest('.label')).not.toBeNull();
    expect(fold.getAttribute('aria-expanded')).toBe('false');
    expect(fold.getAttribute('aria-label')).toBe('Expand Hero');
    fold.click();
    expect(host.toggled).toEqual(['g']);
    // The press folds; it doesn't select.
    expect(host.selected()).toBe('r9');
    host.labels.set(false);
    host.rows.update((rows) => rows.map((r) => (r.id === 'g' ? { ...r, expanded: true } : r)));
    fixture.detectChanges();
    fold = q('button.fold')!;
    expect(fold.closest('.lane')).not.toBeNull();
    expect(fold.getAttribute('aria-expanded')).toBe('true');
    fold.click();
    expect(host.toggled).toEqual(['g', 'g']);
  });

  it('marks a quiet bar, which keeps its edges', () => {
    const bars = fixture.nativeElement.querySelectorAll('.bar.quiet');
    expect(bars.length).toBe(1);
    expect(bars[0].querySelectorAll('.edge').length).toBe(2);
  });
});
