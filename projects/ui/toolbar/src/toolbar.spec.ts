import { FlexibleConnectedPositionStrategy } from '@angular/cdk/overlay';
import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MoreHorizontalIcon from '@hugeicons/core-free-icons/MoreHorizontalIcon';
import { UiFloatingToolbar, UiToolbarItem } from './floating-toolbar';
import { UiTooltip } from '@zouriel/ui/overlay';
import type { UiToolbarRect } from './place';
import { UiToolRail, type UiTool } from './tool-rail';

/** jsdom lays nothing out: this hands every observed element the size `sizeOf` gives it. */
class FakeResizeObserver {
  static all = new Set<FakeResizeObserver>();
  readonly seen = new Set<Element>();
  constructor(private readonly cb: (entries: ResizeObserverEntry[]) => void) { FakeResizeObserver.all.add(this); }
  observe(el: Element) { this.seen.add(el); }
  unobserve(el: Element) { this.seen.delete(el); }
  disconnect() { this.seen.clear(); FakeResizeObserver.all.delete(this); }
  static flush(sizeOf: (el: Element) => { w: number; h: number } | null) {
    for (const o of [...this.all]) {
      const entries = [...o.seen].flatMap((target) => {
        const s = sizeOf(target);
        return s ? [{ target, borderBoxSize: [{ inlineSize: s.w, blockSize: s.h }] } as unknown as ResizeObserverEntry] : [];
      });
      if (entries.length) o.cb(entries);
    }
  }
}

@Component({
  imports: [UiFloatingToolbar, UiToolbarItem, UiTooltip],
  template: `
    <div class="stage" style="position: relative">
      <ui-floating-toolbar label="Text" [anchor]="anchor()" [avoid]="avoid()" [orientation]="orientation()" [quiet]="quiet()">
        <button *uiToolbarItem="'Bold'" (click)="pressed.push('bold')">B</button>
        <button *uiToolbarItem="'Italic'" uiTooltip="Italic" (click)="pressed.push('italic')">I</button>
        <input *uiToolbarItem="'Size'; keepOpen: true" type="range" aria-label="Size" />
        <button *uiToolbarItem="'Colour'; group: true" (click)="pressed.push('colour')">C</button>
        @if (extra()) { <button *uiToolbarItem="'Animate'" (click)="pressed.push('animate')">Animate</button> }
      </ui-floating-toolbar>
    </div>`,
})
class ToolbarHost {
  readonly anchor = signal<UiToolbarRect | null>({ x: 400, y: 300, w: 100, h: 50 });
  readonly avoid = signal<UiToolbarRect | null>(null);
  readonly orientation = signal<'auto' | 'horizontal' | 'vertical'>('auto');
  readonly quiet = signal(false);
  readonly extra = signal(true);
  readonly bar = viewChild.required(UiFloatingToolbar);
  readonly pressed: string[] = [];
}

describe('UiFloatingToolbar', () => {
  const original = globalThis.ResizeObserver;
  let width = 1000;
  let fixture: ReturnType<typeof TestBed.createComponent<ToolbarHost>>;
  let host: ToolbarHost;
  const el = () => fixture.nativeElement.querySelector('ui-floating-toolbar') as HTMLElement;
  const q = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
  const settle = () => {
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      FakeResizeObserver.flush((t) => (t.classList.contains('in') ? { w: 30, h: 30 } : t.classList.contains('stage') ? { w: width, h: 700 } : null));
    }
    fixture.detectChanges();
  };
  const key = (k: string, on: Element = document.activeElement!) => {
    on.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    width = 1000;
    fixture = TestBed.createComponent(ToolbarHost);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    const stage = fixture.nativeElement.querySelector('.stage') as HTMLElement;
    Object.defineProperty(stage, 'clientWidth', { get: () => width });
    Object.defineProperty(stage, 'clientHeight', { get: () => 700 });
    // jsdom has no offsetParent.
    Object.defineProperty(el(), 'offsetParent', { get: () => stage });
    settle();
  });
  afterEach(() => {
    fixture.destroy();
    globalThis.ResizeObserver = original;
  });

  it('is a named toolbar that stays hidden until it knows its size, and without an anchor', () => {
    expect(el().getAttribute('role')).toBe('toolbar');
    expect(el().getAttribute('aria-label')).toBe('Text');
    expect(el().classList.contains('shown')).toBe(true);
    // 5 cells of 32, a divider, 4 gaps and the edge: 187 wide, 42 high, centred above.
    expect(el().style.transform).toBe('translate3d(357px, 246px, 0)');
    host.anchor.set(null);
    fixture.detectChanges();
    expect(el().classList.contains('shown')).toBe(false);
  });

  it('follows moveTo without change detection, until the anchor changes', () => {
    host.bar().moveTo({ x: 500, y: 400, w: 100, h: 50 });
    expect(el().style.transform).toBe('translate3d(457px, 346px, 0)');
    host.anchor.set({ x: 400, y: 310, w: 100, h: 50 });
    fixture.detectChanges();
    expect(el().style.transform).toBe('translate3d(357px, 256px, 0)');
  });

  it('stands as a column beside the frame when there is room, and is a row by the object when not', () => {
    host.avoid.set({ x: 300, y: 0, w: 400, h: 700 });
    fixture.detectChanges();
    expect(el().classList.contains('vertical')).toBe(true);
    expect(el().getAttribute('aria-orientation')).toBe('vertical');
    expect(host.bar().side()).toBe('left');
    // 42 wide, 12 from the frame.
    expect(el().style.transform).toMatch(/^translate3d\(246px, /);
    host.avoid.set({ x: 20, y: 0, w: 960, h: 700 });
    fixture.detectChanges();
    expect(el().classList.contains('vertical')).toBe(false);
    expect(host.bar().side()).toBe('top');
    // Told which, it is that whatever the room.
    host.orientation.set('vertical');
    fixture.detectChanges();
    expect(el().classList.contains('vertical')).toBe(true);
    host.orientation.set('horizontal');
    host.avoid.set({ x: 300, y: 0, w: 400, h: 700 });
    fixture.detectChanges();
    expect(el().classList.contains('vertical')).toBe(false);
  });

  it('opens tooltips beside a column, on the side away from the frame, and above a row', () => {
    const connected = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'withPositions');
    const italic = () => el().querySelectorAll('button')[1];
    const side = () => {
      connected.mockClear();
      italic().dispatchEvent(new Event('mouseenter'));
      italic().dispatchEvent(new Event('mouseleave'));
      const p = connected.mock.calls[0][0][0];
      return `${p.overlayX} ${p.overlayY}`;
    };
    expect(side()).toBe('center bottom');
    host.avoid.set({ x: 300, y: 0, w: 400, h: 700 });
    fixture.detectChanges();
    expect(host.bar().side()).toBe('left');
    expect(side()).toBe('end center');
    host.anchor.set({ x: 640, y: 300, w: 40, h: 50 });
    fixture.detectChanges();
    expect(host.bar().side()).toBe('right');
    expect(side()).toBe('start center');
    connected.mockRestore();
  });

  it('puts what does not fit under More, with its label, and brings it back', () => {
    // Three cells, More, three gaps, the edge and the margins: exactly.
    width = 4 * 32 + 3 * 2 + 10 + 16;
    settle();
    expect(el().querySelectorAll('.cell')).toHaveLength(4);
    const more = el().querySelector<HTMLButtonElement>('.more button')!;
    expect(more.getAttribute('aria-expanded')).toBe('false');
    more.click();
    fixture.detectChanges();
    expect(more.getAttribute('aria-expanded')).toBe('true');
    const rows = q('.ui-toolbar-more .row');
    expect(rows.map((r) => r.querySelector('.name')!.textContent)).toEqual(['Colour', 'Animate']);
    // "Animate" says so itself; "C" doesn't.
    expect(rows.map((r) => r.classList.contains('named'))).toEqual([false, true]);
    // A press on the words is a press on the control, and closes it.
    rows[0].querySelector<HTMLElement>('.name')!.click();
    fixture.detectChanges();
    expect(host.pressed).toEqual(['colour']);
    expect(q('.ui-toolbar-more')).toHaveLength(0);
    width = 1000;
    settle();
    expect(el().querySelectorAll('.cell')).toHaveLength(5);
    expect(el().querySelector('.more')).toBeNull();
  });

  it('is out of the way while quiet, and back 120ms after', () => {
    vi.useFakeTimers();
    try {
      host.quiet.set(true);
      fixture.detectChanges();
      expect(el().classList.contains('quiet')).toBe(true);
      host.quiet.set(false);
      fixture.detectChanges();
      vi.advanceTimersByTime(100);
      fixture.detectChanges();
      expect(el().classList.contains('quiet')).toBe(true);
      vi.advanceTimersByTime(30);
      fixture.detectChanges();
      expect(el().classList.contains('quiet')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('has one Tab stop for its buttons, moved by the arrows; a slider keeps its own', () => {
    const buttons = [...el().querySelectorAll<HTMLElement>('button')];
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(el().querySelector('input')!.tabIndex).toBe(0);
    buttons[0].focus();
    key('ArrowRight');
    expect(document.activeElement).toBe(buttons[1]);
    key('End');
    expect(document.activeElement).toBe(buttons[3]);
    key('ArrowRight');
    expect(document.activeElement).toBe(buttons[0]);
    key('ArrowLeft');
    expect(buttons.map((b) => b.tabIndex)).toEqual([-1, -1, -1, 0]);
    // The slider's arrows are the slider's.
    const slider = el().querySelector('input')!;
    slider.focus();
    const e = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    slider.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });

  it('a button that goes takes the Tab stop with it to one that is left', async () => {
    const buttons = () => [...el().querySelectorAll<HTMLElement>('button')];
    buttons()[3].focus();
    host.extra.set(false);
    fixture.detectChanges();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r));
    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1);
  });
});

const tool = (id: string, more: Partial<UiTool> = {}): UiTool => ({ id, label: id, icon: MoreHorizontalIcon, ...more });

@Component({
  imports: [UiToolRail],
  template: `<ui-tool-rail label="Tools" [tools]="tools" [more]="more()" [value]="value()" [orientation]="orientation()" (toolSelect)="picked.push($event.id)" />`,
})
class RailHost {
  readonly tools = [tool('Text'), tool('Shapes'), tool('Photos'), tool('Music', { group: true, toggle: false })];
  readonly more = signal<UiTool[]>([]);
  readonly value = signal<string | null>('Text');
  readonly orientation = signal<'vertical' | 'horizontal'>('vertical');
  readonly picked: string[] = [];
}

describe('UiToolRail', () => {
  const original = globalThis.ResizeObserver;
  let fixture: ReturnType<typeof TestBed.createComponent<RailHost>>;
  let host: RailHost;
  const el = () => fixture.nativeElement.querySelector('ui-tool-rail') as HTMLElement;
  const tools = () => [...el().querySelectorAll<HTMLButtonElement>('.tool')];
  const give = (w: number, h: number) => {
    FakeResizeObserver.flush((t) => (t === el() ? { w, h } : null));
    fixture.detectChanges();
  };

  beforeEach(() => {
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    fixture = TestBed.createComponent(RailHost);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });
  afterEach(() => {
    fixture.destroy();
    globalThis.ResizeObserver = original;
  });

  it('shows each tool with its name, the one in use pressed, and one that only acts without a state', () => {
    expect(tools().map((t) => t.querySelector('.label')!.textContent)).toEqual(['Text', 'Shapes', 'Photos', 'Music']);
    expect(tools().map((t) => t.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', null]);
    tools()[1].click();
    expect(host.picked).toEqual(['Shapes']);
    // It reports; it doesn't change the tool itself.
    fixture.detectChanges();
    expect(tools()[0].getAttribute('aria-pressed')).toBe('true');
  });

  it('puts the tools that do not fit under More, in either direction, and shows the one in use is there', () => {
    // 4 tools, a divider, 3 gaps and the edge.
    const all = 4 * 54 + 9 + 6 + 10;
    give(70, all);
    expect(tools()).toHaveLength(4);
    // Without the last one and its divider, More fits in its place; a px less and one more goes.
    give(70, all - 1);
    expect(tools().map((t) => t.textContent!.trim())).toEqual(['Text', 'Shapes', 'Photos', 'More']);
    give(70, all - 10);
    expect(tools().map((t) => t.textContent!.trim())).toEqual(['Text', 'Shapes', 'More']);
    expect(tools()[2].classList.contains('on')).toBe(false);
    host.value.set('Photos');
    fixture.detectChanges();
    expect(tools()[2].classList.contains('on')).toBe(true);
    tools()[2].click();
    fixture.detectChanges();
    const items = [...document.querySelectorAll<HTMLButtonElement>('.ui-tool-menu .item')];
    expect(items.map((i) => i.textContent!.trim())).toEqual(['Photos', 'Music']);
    items[1].click();
    fixture.detectChanges();
    expect(host.picked).toEqual(['Music']);
    expect(document.querySelector('.ui-tool-menu')).toBeNull();
    host.orientation.set('horizontal');
    fixture.detectChanges();
    give(3 * 64 + 2 * 2 + 10, 64);
    expect(tools()).toHaveLength(3);
  });

  it('asks for the room every tool needs, however many are tucked away', () => {
    const want = () => el().querySelector<HTMLElement>('.want')!.style.height;
    const all = want();
    give(70, 130);
    expect(tools().length).toBeLessThan(4);
    expect(want()).toBe(all);
  });
});
