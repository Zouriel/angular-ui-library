import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UiStringsService, uiStringsDv } from '@zouriel/ui';
import Home01Icon from '@hugeicons/core-free-icons/Home01Icon';
import { UiPickerPoint, UiPointPicker } from './point-picker';

const START: UiPickerPoint[] = [
  { id: 'a', x: 0.25, y: 0.5, label: 'Door' },
  { id: 'b', x: 0.75, y: 0.5, label: 'Window', icon: Home01Icon },
];

@Component({
  imports: [UiPointPicker],
  template: `<ui-point-picker src="pic.jpg" alt="Plan" [ratio]="2" [maxHeight]="maxHeight()" [disabled]="disabled()" [path]="path()"
    [(points)]="points" [(active)]="active" (committed)="commits.push($event)" />`,
})
class Host {
  points = signal(START);
  active = signal<string | null>(null);
  disabled = signal(false);
  path = signal(false);
  maxHeight = signal<number | undefined>(undefined);
  commits: UiPickerPoint[][] = [];
}

describe('ui-point-picker', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let el: HTMLElement;
  const frame = () => el.querySelector<HTMLElement>('.frame')!;
  const handles = () => [...el.querySelectorAll<HTMLButtonElement>('button.handle')];
  const at = (id: string) => host.points().find((p) => p.id === id)!;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
    // jsdom has no layout: the picture is 200 x 100 at (10, 20).
    frame().getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 100, right: 210, bottom: 120, x: 10, y: 20, toJSON: () => ({}) }) as DOMRect;
  });

  const pointer = (target: Element, type: string, clientX: number, clientY: number, pointerId = 1) => {
    const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, button: 0 });
    Object.defineProperty(e, 'pointerId', { value: pointerId });
    target.dispatchEvent(e);
    fixture.detectChanges();
    return e;
  };
  const click = (target: Element, clientX: number, clientY: number) => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX, clientY }));
    fixture.detectChanges();
  };
  const key = (target: Element, type: 'keydown' | 'keyup', name: string, shiftKey = false) => {
    const e = new KeyboardEvent(type, { key: name, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(e);
    fixture.detectChanges();
    return e;
  };

  it('shows a number, or the icon, in each handle and names it', () => {
    expect(handles()[0].textContent!.trim()).toBe('1');
    expect(handles()[1].querySelector('hugeicons-icon path[stroke]')).toBeTruthy();
    expect(handles()[1].textContent!.trim()).toBe('');
    expect(handles()[0].getAttribute('aria-label')).toBe('Door');
    expect(handles()[0].getAttribute('role')).toBe('slider');
    expect(handles()[0].getAttribute('aria-valuenow')).toBe('25');
    expect(handles()[0].getAttribute('aria-valuetext')).toBe('25% across, 50% down');
    expect(el.querySelector('img')!.alt).toBe('Plan');
  });

  it('speaks the position in the app language', () => {
    TestBed.inject(UiStringsService).set(uiStringsDv);
    fixture.detectChanges();
    expect(handles()[0].getAttribute('aria-valuetext')).toBe(uiStringsDv.pointPosition.replace('{x}', '25').replace('{y}', '50'));
  });

  it('drags a handle, emitting while it moves and committing once', () => {
    const [a] = handles();
    // Pressed 5px right of the point's centre (60, 70): the grab offset is kept, so nothing jumps.
    expect(pointer(a, 'pointerdown', 65, 70).defaultPrevented).toBe(true);
    expect(host.active()).toBe('a');
    expect(at('a').x).toBe(0.25);
    pointer(a, 'pointermove', 105, 90);
    expect(at('a')).toMatchObject({ x: 0.45, y: 0.7 });
    pointer(a, 'pointermove', 125, 90);
    expect(at('a').x).toBe(0.55);
    expect(host.commits).toHaveLength(0);
    pointer(a, 'pointerup', 125, 90);
    pointer(a, 'lostpointercapture', 125, 90);
    expect(host.commits).toHaveLength(1);
    expect(host.commits[0][0]).toMatchObject({ id: 'a', x: 0.55, y: 0.7 });
    expect(handles()[0].style.left).toBe('55.00000000000001%');
  });

  it('clamps to the picture', () => {
    const [a] = handles();
    pointer(a, 'pointerdown', 60, 70);
    pointer(a, 'pointermove', 900, -900);
    expect(at('a')).toMatchObject({ x: 1, y: 0 });
    pointer(a, 'pointercancel', 900, -900);
    expect(host.commits).toHaveLength(1);
  });

  it('ignores another pointer, and a press that barely moves commits nothing', () => {
    const [a, b] = handles();
    pointer(a, 'pointerdown', 60, 70, 1);
    pointer(b, 'pointerdown', 160, 70, 2);
    pointer(a, 'pointermove', 100, 70, 2);
    pointer(a, 'pointermove', 61, 71, 1);
    pointer(a, 'pointerup', 61, 71, 1);
    click(a, 61, 71);
    expect(at('a')).toMatchObject({ x: 0.25, y: 0.5 });
    expect(host.active()).toBe('a');
    expect(host.commits).toHaveLength(0);
  });

  it('moves the active point to a click on the picture, and nothing without one', () => {
    click(frame(), 110, 45);
    expect(host.points()).toEqual(START);
    host.active.set('b');
    fixture.detectChanges();
    click(frame(), 110, 45);
    expect(at('b')).toMatchObject({ x: 0.5, y: 0.25 });
    expect(at('a')).toMatchObject({ x: 0.25, y: 0.5 });
    expect(host.commits).toHaveLength(1);
    click(frame(), 110, 45);
    expect(host.commits).toHaveLength(1);
  });

  it('moves a focused handle with the arrows, 0.05 with Shift, committing once per press', () => {
    const [a] = handles();
    expect(key(a, 'keydown', 'ArrowRight').defaultPrevented).toBe(true);
    key(a, 'keydown', 'ArrowRight');
    expect(at('a').x).toBe(0.27);
    expect(host.active()).toBe('a');
    expect(host.commits).toHaveLength(0);
    key(a, 'keyup', 'ArrowRight');
    expect(host.commits).toHaveLength(1);
    key(a, 'keydown', 'ArrowUp', true);
    key(a, 'keyup', 'ArrowUp', true);
    key(a, 'keydown', 'ArrowDown');
    key(a, 'keyup', 'ArrowDown');
    key(a, 'keydown', 'ArrowLeft', true);
    key(a, 'keyup', 'ArrowLeft', true);
    expect(at('a')).toMatchObject({ x: 0.22, y: 0.46 });
    expect(host.commits).toHaveLength(4);
    expect(handles()[0].getAttribute('aria-valuetext')).toBe('22% across, 46% down');
  });

  it('adds up presses that arrive before the view redraws', () => {
    const [a] = handles();
    for (const name of ['ArrowRight', 'ArrowDown']) {
      a.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
      a.dispatchEvent(new KeyboardEvent('keyup', { key: name, bubbles: true }));
    }
    expect(at('a')).toMatchObject({ x: 0.26, y: 0.51 });
    expect(host.commits).toHaveLength(2);
  });

  it('commits a held key when focus leaves, and not at the edge', () => {
    host.points.set([{ id: 'a', x: 0, y: 0.5, label: 'Door' }]);
    fixture.detectChanges();
    const [a] = handles();
    key(a, 'keydown', 'ArrowLeft');
    key(a, 'keyup', 'ArrowLeft');
    expect(host.commits).toHaveLength(0);
    key(a, 'keydown', 'ArrowRight');
    a.dispatchEvent(new Event('blur'));
    expect(host.commits).toHaveLength(1);
  });

  it('makes a clicked (or Enter-pressed) handle active', () => {
    handles()[1].click();
    fixture.detectChanges();
    expect(host.active()).toBe('b');
    expect(handles()[1].classList.contains('active')).toBe(true);
    expect(handles()[1].getAttribute('aria-current')).toBe('true');
    expect(host.points()).toEqual(START);
  });

  it('does nothing while disabled', () => {
    host.active.set('a');
    host.disabled.set(true);
    fixture.detectChanges();
    const [a] = handles();
    expect(a.disabled).toBe(true);
    pointer(a, 'pointerdown', 60, 70);
    pointer(a, 'pointermove', 100, 90);
    pointer(a, 'pointerup', 100, 90);
    key(a, 'keydown', 'ArrowRight');
    click(frame(), 110, 45);
    expect(host.points()).toEqual(START);
    expect(host.commits).toHaveLength(0);
  });

  it('draws the path only when asked, through the points in order', () => {
    expect(el.querySelector('svg.path')).toBeNull();
    host.path.set(true);
    fixture.detectChanges();
    expect(el.querySelector('svg.path .line')!.getAttribute('points')).toBe('25,50 75,50');
  });

  it('keeps the given ratio and narrows to the max height', () => {
    expect(frame().style.getPropertyValue('--ui-point-ratio')).toBe('2');
    expect(frame().style.maxWidth).toBe('');
    host.maxHeight.set(120);
    fixture.detectChanges();
    expect(frame().style.maxWidth).toBe('240px');
  });

  it('keeps handles out of page scrolling but leaves the picture to it', () => {
    const css = ((UiPointPicker as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles).join('\n');
    expect(css).toMatch(/\.handle\[[^\]]*\]\s*{[^}]*touch-action:\s*none/);
    expect(css).not.toMatch(/\.frame\[[^\]]*\]\s*{[^}]*touch-action/);
    expect(css).toContain('var(--ui-size-touch)');
  });
});

describe('ui-point-picker without a ratio', () => {
  it('takes the picture\'s own once it loads', async () => {
    const fixture = TestBed.createComponent(UiPointPicker);
    fixture.componentRef.setInput('src', 'pic.jpg');
    await fixture.whenStable();
    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    Object.defineProperty(img, 'naturalWidth', { value: 300 });
    Object.defineProperty(img, 'naturalHeight', { value: 100 });
    img.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.frame').style.getPropertyValue('--ui-point-ratio')).toBe('3');
  });
});
