import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { UiBrush } from './ink';
import { rectContour, type UiPathItem, type UiPointRef } from './path';
import { UiPathEditor, type UiInkStroke, type UiPathEditorMode } from './path-editor';
import type { UiBox } from './transform-box';

globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as unknown as typeof ResizeObserver;

@Component({
  imports: [UiPathEditor],
  template: `
    <div (pointerdown)="bubbled = bubbled + 1" (wheel)="wheels = wheels + 1">
      <ui-path-editor [box]="box()" [scale]="1" [pointerScale]="zoom()" [width]="100" [height]="50" [items]="items()" [mode]="mode()" [brush]="brush"
        [(selectedId)]="selectedId" [(selectedPoint)]="selectedPoint" (itemsPreview)="previews.push($event)" [paint]="paint()"
        (itemsChange)="changes.push($event); items.set($event)" (stroke)="strokes.push($event)" (emptyTap)="empties = empties + 1" />
    </div>`,
})
class Host {
  // A 100 × 50 path drawn at half size, turned a quarter, with its middle at (200, 100).
  readonly box = signal<UiBox | null>({ x: 175, y: 87.5, w: 50, h: 25, rotate: 90 });
  readonly zoom = signal(1);
  readonly items = signal<UiPathItem[]>([{ id: 'a', contours: [rectContour(0, 0, 100, 50)] }]);
  readonly mode = signal<UiPathEditorMode>('points');
  readonly paint = signal<boolean | null>(null);
  readonly brush: UiBrush = { kind: 'pen', size: 4 };
  readonly selectedId = signal<string | null>('a');
  readonly selectedPoint = signal<UiPointRef | null>(null);
  readonly previews: (UiPathItem[] | null)[] = [];
  readonly changes: UiPathItem[][] = [];
  readonly strokes: UiInkStroke[] = [];
  empties = 0;
  bubbled = 0;
  wheels = 0;
}

describe('UiPathEditor in place', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const q = (s: string) => fixture.nativeElement.querySelector(s) as SVGElement;
  /** Where a path point is on screen: half size, a quarter turn about (200, 100), times the zoom. */
  const at = (x: number, y: number) => ({ clientX: (200 - (y - 25) / 2) * host.zoom(), clientY: (100 + (x - 50) / 2) * host.zoom() });
  const send = (kind: string, pos: { clientX: number; clientY: number }, id = 1, type = 'mouse', on: Element = q('svg.surface')) => {
    on.dispatchEvent(Object.assign(new Event(kind, { bubbles: true, cancelable: true }), {
      pointerId: id, pointerType: type, button: 0, pressure: 0.5, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, ...pos,
    }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lays the path over the box, turn included, with nothing of its own behind it', () => {
    expect(q('svg.surface > g').getAttribute('transform')).toBe('translate(200 100) rotate(90) scale(0.5) translate(-50 -25)');
    expect(q('svg.surface').hasAttribute('viewBox')).toBe(false);
    expect(q('.artboard')).toBeNull();
    // The host shows the real object: the item is an outline.
    expect(q('.item').classList.contains('bare')).toBe(true);
    host.paint.set(true);
    fixture.detectChanges();
    expect(q('.item').classList.contains('bare')).toBe(false);
  });

  it('drags a point where the pointer goes, on a turned and zoomed stage, reporting it live and once at the end', () => {
    for (const zoom of [0.5, 1, 8]) {
      host.zoom.set(zoom);
      host.items.set([{ id: 'a', contours: [rectContour(0, 0, 100, 50)] }]);
      host.previews.length = host.changes.length = 0;
      fixture.detectChanges();
      send('pointerdown', at(100, 50));
      send('pointermove', at(120, 60));
      expect(host.previews).toHaveLength(1);
      expect(host.changes).toHaveLength(0);
      send('pointermove', at(130, 70));
      send('pointerup', at(130, 70));
      expect(host.previews).toHaveLength(2);
      expect(host.changes).toHaveLength(1);
      const p = host.changes[0][0].contours[0].points[2];
      expect(p.x).toBeCloseTo(130, 6);
      expect(p.y).toBeCloseTo(70, 6);
      expect(host.previews[1]).toEqual(host.changes[0]);
    }
  });

  it('points keep their size on screen at every zoom', () => {
    for (const zoom of [0.5, 1, 3, 8]) {
      host.zoom.set(zoom);
      fixture.detectChanges();
      const unitsAcross = parseFloat(q('.knob.point').getAttribute('width')!);
      // Half size, times the zoom.
      expect(unitsAcross * 0.5 * zoom).toBeCloseTo(8, 6);
      expect(q('svg.surface').closest('ui-path-editor')!.getAttribute('style')).toContain(`--ui-path-px: ${1 / zoom}`);
    }
  });

  it('a press between two crowded points takes the nearer one', () => {
    // 8 units apart is 4px on screen; the later point is drawn on top.
    host.items.set([{ id: 'a', contours: [{ closed: false, points: [{ x: 40, y: 20 }, { x: 48, y: 20 }] }] }]);
    fixture.detectChanges();
    const top = fixture.nativeElement.querySelectorAll('.knob.point')[1] as Element;
    send('pointerdown', at(41, 20), 1, 'mouse', top);
    send('pointerup', at(41, 20));
    expect(host.selectedPoint()).toEqual({ contour: 0, point: 0 });
  });

  it('a second finger drops the gesture and leaves both to the host', () => {
    send('pointerdown', at(100, 50), 1, 'touch');
    send('pointermove', at(130, 70), 1, 'touch');
    expect(host.previews.at(-1)).not.toBeNull();
    send('pointerdown', at(0, 0), 2, 'touch');
    expect(host.previews.at(-1)).toBeNull();
    send('pointermove', at(160, 90), 1, 'touch');
    send('pointerup', at(160, 90), 1, 'touch');
    send('pointerup', at(0, 0), 2, 'touch');
    expect(host.changes).toHaveLength(0);
    expect(host.bubbled).toBe(2);
  });

  it('a pinch in pen mode takes back the corner its first finger placed', () => {
    host.mode.set('pen');
    host.selectedId.set(null);
    fixture.detectChanges();
    send('pointerdown', at(10, 10), 1, 'touch');
    send('pointerup', at(10, 10), 1, 'touch');
    expect(q('.pen')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.pen .point')).toHaveLength(1);
    send('pointerdown', at(60, 10), 1, 'touch');
    send('pointerdown', at(90, 40), 2, 'touch');
    expect(fixture.nativeElement.querySelectorAll('.pen .point')).toHaveLength(1);
  });

  it('never pans or zooms itself', () => {
    const before = q('svg.surface > g').getAttribute('transform');
    send('pointerdown', at(300, 300), 1, 'touch');
    send('pointermove', at(200, 200), 1, 'touch');
    send('pointerup', at(200, 200), 1, 'touch');
    const wheel = Object.assign(new Event('wheel', { bubbles: true, cancelable: true }), { ctrlKey: true, metaKey: false, deltaY: -100, clientX: 200, clientY: 100 });
    q('svg.surface').dispatchEvent(wheel);
    fixture.detectChanges();
    expect(wheel.defaultPrevented).toBe(false);
    expect(host.wheels).toBe(1);
    expect(q('svg.surface > g').getAttribute('transform')).toBe(before);
    expect(host.empties).toBe(0);
  });

  it('a tap on nothing is reported, in points and objects modes', () => {
    for (const mode of ['points', 'objects'] as const) {
      host.mode.set(mode);
      host.empties = 0;
      fixture.detectChanges();
      send('pointerdown', at(300, 300));
      send('pointerup', at(300, 300));
      expect(host.empties).toBe(1);
      // Inside the shape, away from its points and edges.
      send('pointerdown', at(50, 25), 1, 'mouse', q('.item'));
      send('pointerup', at(50, 25), 1, 'mouse', q('.item'));
      expect(host.empties).toBe(1);
    }
  });

  it('draws and pens in the path\'s own units', () => {
    host.mode.set('draw');
    fixture.detectChanges();
    send('pointerdown', at(10, 10));
    send('pointermove', at(60, 40));
    send('pointerup', at(60, 40));
    const s = host.strokes[0].samples;
    expect(s[0].x).toBeCloseTo(10, 6);
    expect(s[0].y).toBeCloseTo(10, 6);
    expect(s.at(-1)!.x).toBeCloseTo(60, 6);
    host.mode.set('pen');
    host.selectedId.set(null);
    fixture.detectChanges();
    for (const [x, y] of [[0, 0], [80, 0], [80, 40]]) { send('pointerdown', at(x, y)); send('pointerup', at(x, y)); }
    send('pointerdown', at(0, 0));
    send('pointerup', at(0, 0));
    const made = host.changes.at(-1)!.at(-1)!.contours[0];
    expect(made.closed).toBe(true);
    expect(made.points[2].x).toBeCloseTo(80, 6);
    expect(made.points[2].y).toBeCloseTo(40, 6);
  });

  it('a tiny shape in objects mode keeps a body to drag, with its corners outside it', () => {
    host.items.set([{ id: 'a', contours: [rectContour(40, 20, 8, 8)] }]);
    host.mode.set('objects');
    fixture.detectChanges();
    // 4px on screen: the body reaches 24px, and the corner knobs clear it.
    expect(parseFloat(q('.hit.body').getAttribute('width')!) * 0.5).toBeCloseTo(24, 6);
    const nw = q('.knob[data-corner="nw"]');
    expect((40 - parseFloat(nw.getAttribute('cx')!)) * 0.5).toBeGreaterThan(10);
    // Big enough on screen, the corners sit on it.
    host.zoom.set(20);
    fixture.detectChanges();
    expect(q('.hit.body')).toBeNull();
    expect(parseFloat(q('.knob[data-corner="nw"]').getAttribute('cx')!)).toBeCloseTo(40, 6);
  });
});
