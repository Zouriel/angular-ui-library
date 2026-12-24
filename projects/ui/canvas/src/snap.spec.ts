import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { UiSnapGuides, uiRotatedBounds, uiSnap, type UiGuide } from './snap';

describe('uiSnap', () => {
  const target = { x: 100, y: 100, w: 50, h: 50 };

  it('snaps the nearest edge within the threshold and reports a guide', () => {
    const r = uiSnap({ x: 153, y: 300, w: 20, h: 20 }, [target], 5);
    expect(r.dx).toBe(-3); // left edge onto the target's right edge
    expect(r.dy).toBe(0);
    expect(r.guides).toEqual([{ orientation: 'vertical', at: 150, from: 100, to: 320 }]);
  });

  it('snaps centres to centres', () => {
    const r = uiSnap({ x: 116, y: 116, w: 20, h: 20 }, [target], 2);
    expect(r.dx).toBe(-1);
    expect(r.dy).toBe(-1);
  });

  it('leaves things alone outside the threshold', () => {
    const r = uiSnap({ x: 400, y: 400, w: 20, h: 20 }, [target], 5);
    expect(r).toEqual({ dx: 0, dy: 0, guides: [] });
  });

  it('snaps to extra lines such as the stage centre', () => {
    const r = uiSnap({ x: 182, y: 0, w: 20, h: 20 }, [], 4, { vertical: [195] });
    expect(r.dx).toBe(3);
  });
});

describe('uiRotatedBounds', () => {
  it('is the box itself when unrotated', () => {
    expect(uiRotatedBounds({ x: 1, y: 2, w: 3, h: 4 })).toEqual({ x: 1, y: 2, w: 3, h: 4 });
  });

  it('swaps width and height at 90° about the same centre', () => {
    const b = uiRotatedBounds({ x: 0, y: 0, w: 100, h: 20, rotate: 90 });
    expect(b.w).toBeCloseTo(20);
    expect(b.h).toBeCloseTo(100);
    expect(b.x + b.w / 2).toBeCloseTo(50);
    expect(b.y + b.h / 2).toBeCloseTo(10);
  });
});

@Component({ imports: [UiSnapGuides], template: `<ui-snap-guides [guides]="guides()" [scale]="scale()" />` })
class Host {
  guides = signal<readonly UiGuide[]>([]);
  scale = signal(1);
}

describe('ui-snap-guides', () => {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  const native = proto['animate'];
  afterEach(() => {
    if (native) proto['animate'] = native;
    else delete proto['animate'];
  });

  async function setup() {
    const f = TestBed.createComponent(Host);
    const settle = async () => { f.detectChanges(); await f.whenStable(); };
    await settle();
    return { f, settle, lines: () => [...(f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.g')] };
  }

  it('keeps its lines in the page and moves them by one paused animation each', async () => {
    const frames = new Map<Element, string>();
    let made = 0, paused = 0;
    proto['animate'] = function (this: Element, k: { transform: string[] }) {
      made++;
      frames.set(this, k.transform[1]);
      return { pause: () => paused++, effect: { setKeyframes: (n: { transform: string[] }) => frames.set(this, n.transform[1]) } };
    };
    const { f, settle, lines } = await setup();
    const [a, b] = lines();
    expect(lines()).toHaveLength(2);
    expect([frames.get(a), frames.get(b)]).toEqual(['scale(0)', 'scale(0)']);

    f.componentInstance.guides.set([{ orientation: 'vertical', at: 100.5, from: 10, to: 60 }, { orientation: 'horizontal', at: 20.5, from: 5, to: 45 }]);
    await settle();
    expect(frames.get(a)).toBe('translate(100px, 10px) scale(1, 50)');
    expect(frames.get(b)).toBe('translate(5px, 20px) scale(40, 1)');

    f.componentInstance.guides.set([{ orientation: 'horizontal', at: 10.25, from: 0, to: 30 }]);
    f.componentInstance.scale.set(2);
    await settle();
    expect(lines()).toEqual([a, b]);
    expect(frames.get(a)).toBe('translate(0px, 20px) scale(60, 1)');
    expect(frames.get(b)).toBe('scale(0)');
    expect([made, paused]).toEqual([2, 2]);
    expect(a.getAttribute('style')).toBeNull();
  });

  it('grows for more guides than two, and still draws where animate is missing', async () => {
    delete proto['animate'];
    const { f, settle, lines } = await setup();
    f.componentInstance.guides.set([1, 2, 3].map((n) => ({ orientation: 'vertical' as const, at: n * 10 + 0.5, from: 0, to: 9 })));
    await settle();
    expect(lines().map((l) => l.style.transform)).toEqual([1, 2, 3].map((n) => `translate(${n * 10}px, 0px) scale(1, 9)`));
  });
});
