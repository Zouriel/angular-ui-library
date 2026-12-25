import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiScrubber } from './scrubber';

@Component({
  imports: [UiScrubber],
  template: `<ui-scrubber [length]="2000" [fit]="fit()" [thumbnails]="pictures()" [lanes]="[{ start: 0, end: 900 }, { start: 100, end: 500 }]" [(value)]="value" (settle)="settles.push($event)" />`,
})
class Host {
  readonly fit = signal(true);
  readonly pictures = signal<(string | null)[]>(['data:,a', null, 'data:,c']);
  readonly value = signal(300);
  readonly settles: number[] = [];
}

describe('UiScrubber fit and thumbnails (0.132.0)', () => {
  const original = globalThis.ResizeObserver;
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: Host;
  const strip = () => fixture.nativeElement.querySelector('ui-scrubber') as HTMLElement;
  const pointer = (kind: string, x: number, on: EventTarget = window) => {
    on.dispatchEvent(Object.assign(new Event(kind, { bubbles: true, cancelable: true }), { pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: 0 }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    // Specs share one page, and another may have left it without animation frames.
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    // The strip is 500px wide: 4 units to a pixel.
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) { cb([{ contentRect: { width: 500 } } as ResizeObserverEntry], this as unknown as ResizeObserver); }
      observe() {} unobserve() {} disconnect() {}
    } as unknown as typeof ResizeObserver;
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(() => { globalThis.ResizeObserver = original; vi.unstubAllGlobals(); });

  it('shows the whole length, and the playhead moves over it', () => {
    expect(strip().querySelector<HTMLElement>('.track')!.style.width).toBe('500px');
    expect(strip().querySelector<HTMLElement>('.track')!.style.transform).toBe('translateX(0px)');
    expect(strip().querySelector<HTMLElement>('.playhead')!.style.left).toBe('75px');
  });

  it('a press jumps there and a drag follows the pointer, forwards to the right', () => {
    pointer('pointerdown', 100, strip());
    expect(host.value()).toBe(400);
    pointer('pointermove', 150);
    expect(host.value()).toBe(600);
    pointer('pointerup', 150);
    expect(host.settles).toEqual([600]);
    pointer('pointerdown', 490, strip());
    pointer('pointermove', 900);
    expect(host.value()).toBe(2000);
    pointer('pointerup', 900);
  });

  it('without fit it slides as before', () => {
    host.fit.set(false);
    fixture.detectChanges();
    pointer('pointerdown', 100, strip());
    expect(host.value()).toBe(300);
    pointer('pointermove', 90);
    expect(host.value()).toBe(340);
    pointer('pointerup', 90);
  });

  it('draws a film of the pictures, quiet where one is missing', () => {
    const cells = [...strip().querySelectorAll('.picture')];
    expect(cells.map((c) => !!c.querySelector('img'))).toEqual([true, false, true]);
    expect(strip().classList.contains('film')).toBe(true);
    // The layers are thin lines at its foot.
    const lanes = () => [...strip().querySelectorAll<HTMLElement>('.lane')].map((l) => [l.style.top, l.style.height]);
    expect(lanes()).toEqual([['72%', '10%'], ['86%', '10%']]);
    host.pictures.set([]);
    fixture.detectChanges();
    expect(strip().querySelector('.pictures')).toBeNull();
    expect(strip().classList.contains('film')).toBe(false);
    expect(lanes()[0][1]).toBe('30%');
  });
});
