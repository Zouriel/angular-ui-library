import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { type UiHandleLayout, uiHandleLayout } from './handles';
import { UiTransformBox, type UiBox } from './transform-box';

const ids = (l: UiHandleLayout) => l.handles.map((p) => p.handle.id).sort();
const corner = (l: UiHandleLayout, id: string) => l.handles.find((p) => p.handle.id === id)!;
type Rect = { left: number; top: number; width: number; height: number };
const overlaps = (a: Rect, b: Rect) =>
  a.left < b.left + b.width - 1e-6 && b.left < a.left + a.width - 1e-6 && a.top < b.top + b.height - 1e-6 && b.top < a.top + a.height - 1e-6;

describe('uiHandleLayout', () => {
  it('a roomy box has eight handles, centred on its corners and edges', () => {
    for (const coarse of [false, true]) {
      const l = uiHandleLayout(300, 200, coarse);
      expect(ids(l)).toEqual(['e', 'n', 'ne', 'nw', 's', 'se', 'sw', 'w']);
      const se = corner(l, 'se');
      expect([se.left + se.dotX, se.top + se.dotY]).toEqual([300, 200]);
      expect(se.width).toBe(coarse ? 44 : 24);
      expect([l.bodyX, l.bodyY]).toEqual([0, 0]);
    }
  });

  it('edge handles go first, then the corners move outside', () => {
    // 60px square under a finger: corners only, still on the corners.
    const mid = uiHandleLayout(60, 60, true);
    expect(ids(mid)).toEqual(['ne', 'nw', 'se', 'sw']);
    const nw = corner(mid, 'nw');
    expect(nw.left + nw.dotX).toBeCloseTo(0, 6);
    // 6px: the whole dot is off the box, and clear of it.
    for (const coarse of [false, true]) {
      const l = uiHandleLayout(6, 6, coarse);
      expect(ids(l)).toEqual(['ne', 'nw', 'se', 'sw']);
      const p = corner(l, 'nw');
      expect(p.left + p.dotX).toBeLessThan(coarse ? -20 : -10);
      expect(l.below).toBeGreaterThan(0);
    }
  });

  it('a line keeps the handles at its two ends', () => {
    expect(ids(uiHandleLayout(300, 6, true))).toEqual(['e', 'ne', 'nw', 'se', 'sw', 'w']);
    expect(ids(uiHandleLayout(6, 300, false))).toEqual(['n', 'ne', 'nw', 's', 'se', 'sw']);
    expect(ids(uiHandleLayout(300, 6, true, true))).toEqual(['ne', 'nw', 'se', 'sw']);
  });

  it('no hit area ever takes the middle of the box from the body, or overlaps another handle', () => {
    for (const coarse of [false, true]) {
      const keep = coarse ? 44 : 24;
      const hit = keep;
      for (const w of [2, 6, 14, 24, 30, 44, 50, 58, 72, 88, 90, 132, 200, 500])
        for (const h of [2, 6, 14, 24, 30, 44, 50, 58, 72, 88, 90, 132, 200, 500]) {
          const l = uiHandleLayout(w, h, coarse);
          const middle = { left: w / 2 - keep / 2, top: h / 2 - keep / 2, width: keep, height: keep };
          // The body's own area covers that middle.
          expect(-l.bodyX).toBeLessThanOrEqual(middle.left + 1e-6);
          expect(-l.bodyY).toBeLessThanOrEqual(middle.top + 1e-6);
          for (const p of [...l.handles, l.knob]) {
            expect(overlaps(p, middle), `${w}x${h} ${coarse}`).toBe(false);
            // The dot is inside what can be pressed.
            expect(p.dotX).toBeGreaterThanOrEqual(0);
            expect(p.dotX).toBeLessThanOrEqual(p.width);
            expect(p.dotY).toBeGreaterThanOrEqual(0);
            expect(p.dotY).toBeLessThanOrEqual(p.height);
          }
          for (const p of l.handles) {
            expect([p.width, p.height]).toEqual([hit, hit]);
            for (const q of l.handles) if (p !== q) expect(overlaps(p, q), `${w}x${h} ${p.handle.id} ${q.handle.id}`).toBe(false);
            if (coarse) expect(overlaps(p, l.knob), `${w}x${h} knob ${p.handle.id}`).toBe(false);
          }
        }
    }
  });

  it('moves smoothly: a pixel of size never makes a corner jump', () => {
    for (let w = 1; w < 120; w += 0.5) {
      const a = corner(uiHandleLayout(w, 80, true), 'nw');
      const b = corner(uiHandleLayout(w + 0.5, 80, true), 'nw');
      expect(Math.abs(a.left + a.dotX - (b.left + b.dotX))).toBeLessThanOrEqual(0.5);
    }
  });
});

@Component({
  imports: [UiTransformBox],
  template: `<ui-transform-box [box]="box()" [scale]="scale()" [pointerScale]="pointerScale()" (transform)="box.set($event)" />`,
})
class Host {
  readonly box = signal<UiBox>({ x: 10, y: 10, w: 100, h: 60, rotate: 0 });
  readonly scale = signal(1);
  readonly pointerScale = signal<number | null>(null);
}

function pointer(kind: string, x: number, y: number): Event {
  return Object.assign(new Event(kind, { bubbles: true, cancelable: true }), { pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: y, shiftKey: false, altKey: false });
}

describe('UiTransformBox on a scaled stage', () => {
  function make() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = (s: string) => fixture.nativeElement.querySelector(s) as HTMLElement;
    return { fixture, host: fixture.componentInstance, el };
  }

  it('lays its handles out in screen px and scales them back, so they look the same at every zoom', () => {
    const { fixture, host, el } = make();
    expect(el('.chrome').style.transform).toBe('');
    for (const zoom of [0.5, 3, 8]) {
      host.pointerScale.set(zoom);
      fixture.detectChanges();
      // The stage draws it zoom times bigger; this undoes exactly that.
      expect(el('.chrome').style.transform).toBe(`scale(${1 / zoom})`);
      expect(parseFloat(el('.chrome').style.width)).toBeCloseTo(100 * zoom, 6);
      expect(el('.handle[data-h="nw"]').style.width).toBe('24px');
    }
    // An unscaled stage drawn at 2 layout px a unit needs no undoing.
    host.scale.set(2);
    host.pointerScale.set(null);
    fixture.detectChanges();
    expect(el('.chrome').style.transform).toBe('');
    expect(el('.chrome').style.width).toBe('200px');
  });

  it('smallness is judged on screen: the same 6x6 object has all its handles once it is zoomed in enough', () => {
    const { fixture, host, el } = make();
    host.box.set({ x: 10, y: 10, w: 6, h: 6, rotate: 30 });
    fixture.detectChanges();
    expect(el('.handle[data-h="n"]')).toBeNull();
    expect(el('.body').style.inset).toBe('-9px -9px');
    host.pointerScale.set(10);
    fixture.detectChanges();
    expect(el('.handle[data-h="n"]')).not.toBeNull();
    expect(el('.body').style.inset).toBe('0px 0px');
  });

  it('keeps the handle being dragged when the box gets too small for it, and lets it go after', () => {
    const { fixture, el } = make();
    el('.handle[data-h="e"]').dispatchEvent(pointer('pointerdown', 110, 40));
    // From 100 wide down to 10, and 60 tall: too small for edge handles.
    window.dispatchEvent(pointer('pointermove', 20, 40));
    fixture.detectChanges();
    expect(el('.handle[data-h="n"]')).not.toBeNull();
    expect(el('.handle[data-h="e"]')).not.toBeNull();
    window.dispatchEvent(pointer('pointerup', 20, 40));
    fixture.detectChanges();
    expect(el('.handle[data-h="n"]')).toBeNull();
  });
});
