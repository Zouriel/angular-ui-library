import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiChatBubble } from '@zouriel/ui/chat-bubble';
import {
  UiChatActions,
  UiChatComposer,
  UiChatSource,
  UiChatTyping,
  UiChatWidget,
  type UiChatAction,
  type UiChatHeadPosition,
  type UiChatInsets,
  type UiChatLauncherSize,
  type UiChatLauncher,
  type UiChatPosition,
  type UiChatPreviewCloseReason,
} from './public-api';

// The placement tests set the window size; put the real one back so later specs keep a desktop window.
const realViewport = {
  width: Object.getOwnPropertyDescriptor(window, 'innerWidth'),
  height: Object.getOwnPropertyDescriptor(window, 'innerHeight'),
};
const restoreViewport = () => {
  if (realViewport.width) Object.defineProperty(window, 'innerWidth', realViewport.width);
  if (realViewport.height) Object.defineProperty(window, 'innerHeight', realViewport.height);
};
const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
};

@Component({
  imports: [UiChatWidget, UiChatBubble, UiChatComposer, UiChatTyping, UiChatActions, UiChatSource],
  template: `
    <ui-chat-widget
      [(open)]="open"
      [position]="position()"
      [unread]="unread()"
      [launcher]="launcher()"
      [dismissible]="dismissible()"
      title="Help Assistant"
      subtitle="Usually replies instantly"
      notice="Answers come from an AI and cite their source."
      launcherLabel="Open assistant"
      closeLabel="Close assistant"
      label="Ask the Assistant"
      hint="Questions, or help"
      [teaser]="teaser()"
      (dismissed)="dismissedCount = dismissedCount + 1"
      (teaserDismissed)="teaserDismissedCount = teaserDismissedCount + 1"
      (positionChange)="lastPos = $event"
    >
      <button chat-header-actions type="button" id="hdr-act">Help</button>
      <ui-chat-bubble>
        Hello!
        <ui-chat-source label="Guide" href="https://example.com/guide" />
        <ui-chat-source label="Local note" />
      </ui-chat-bubble>
      <ui-chat-typing />
      <div chat-quick-actions>
        <ui-chat-actions [actions]="actions()" [disabled]="actionsDisabled()" (pick)="picked = $event" />
      </div>
      <div chat-footer>
        <ui-chat-composer
          [attach]="true"
          accept=".pdf"
          [multiple]="true"
          [disabled]="composerDisabled()"
          [busy]="composerBusy()"
          (send)="sent.push($event)"
          (files)="pickedFiles = $event"
        />
      </div>
    </ui-chat-widget>
  `,
})
class Host {
  readonly open = signal(false);
  readonly position = signal<UiChatPosition>('end');
  readonly unread = signal(2);
  readonly launcher = signal<UiChatLauncher>('floating');
  readonly teaser = signal('Hi there!');
  readonly actions = signal<UiChatAction[]>([
    { id: 'fill', label: 'Fill It In' },
    { id: 'open', label: 'Open Form' },
  ]);
  readonly actionsDisabled = signal(false);
  readonly composerDisabled = signal(false);
  readonly composerBusy = signal(false);
  picked = '';
  sent: string[] = [];
  pickedFiles: File[] = [];
  readonly dismissible = signal(true);
  dismissedCount = 0;
  teaserDismissedCount = 0;
  lastPos: UiChatHeadPosition | null = null;
}

describe('ui-chat-widget & pieces', () => {
  it('renders floating launcher, unread badge, and dismissible teaser', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const launcher = el.querySelector('.launcher') as HTMLButtonElement;
    expect(launcher.getAttribute('aria-label')).toBe('Open assistant');
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('.badge')!.textContent!.trim()).toBe('2');
    expect(el.querySelector('.teaser')!.textContent).toContain('Hi there!');

    (el.querySelector('.teaser button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.querySelector('.teaser')).toBeNull();
    expect(f.componentInstance.teaserDismissedCount).toBe(1);
  });

  it('tucks the bubble away while the page scrolls down and brings it back on scrolling up or at the end', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const widget = (f.nativeElement as HTMLElement).querySelector('ui-chat-widget') as HTMLElement;
    const root = document.documentElement;
    Object.defineProperty(root, 'scrollHeight', { configurable: true, value: 5000 });
    const scrollTo = (y: number) => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
      window.dispatchEvent(new Event('scroll'));
      f.detectChanges();
    };
    try {
      scrollTo(400);
      expect(widget.classList).toContain('tucked');
      scrollTo(300);
      expect(widget.classList).not.toContain('tucked');
      scrollTo(5000 - window.innerHeight);
      expect(widget.classList).not.toContain('tucked');
    } finally {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
      delete (root as unknown as Record<string, unknown>)['scrollHeight'];
    }
    // Only on phones, never while open or dragging, and never hiding a focused bubble.
    const css = ((UiChatWidget as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    const phone = css.slice(css.indexOf('@media (max-width: 600px)'));
    expect(phone).toMatch(/tucked[^{]*\.open[^{]*\.drag-mode[^{]*\.launcher[^{]*:not\(:focus-visible\)\s*\{[^}]*opacity: 0/);
    expect(phone).toMatch(/\.launcher[^{]*\{\s*width: 52px;\s*height: 52px;/);
  });

  it('opens dialog, moves focus, and closes on Escape', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const launcher = el.querySelector('.launcher') as HTMLButtonElement;
    launcher.click();
    f.detectChanges();
    await Promise.resolve();

    expect(f.componentInstance.open()).toBe(true);
    const panel = el.querySelector('.panel') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.getAttribute('role')).toBe('dialog');
    const titleId = panel.getAttribute('aria-labelledby')!;
    expect(el.querySelector(`#${titleId}`)!.textContent).toBe('Help Assistant');
    expect(el.querySelector('.notice')!.textContent).toContain('Answers come from an AI');
    expect(el.querySelector('#hdr-act')).toBeTruthy();
    expect(document.activeElement).toBe(panel);

    // Escape pressed elsewhere on the page is the page's own.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(f.componentInstance.open()).toBe(true);
    const page = vi.fn();
    document.addEventListener('keydown', page);
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.removeEventListener('keydown', page);
    expect(page).not.toHaveBeenCalled();
    f.detectChanges();
    await Promise.resolve();
    expect(f.componentInstance.open()).toBe(false);
    expect(el.querySelector('.panel')).toBeNull();
    expect(document.activeElement).toBe(launcher);
  });

  it('supports position="start" and hover pill mode', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.position.set('start');
    f.componentInstance.launcher.set('hover');
    f.detectChanges();
    const widget = (f.nativeElement as HTMLElement).querySelector('ui-chat-widget')!;
    expect(widget.classList.contains('at-start')).toBe(true);
    const pill = widget.querySelector('.launcher.pill')!;
    expect(pill).toBeTruthy();
    expect(pill.querySelector('.pill-copy b')!.textContent).toBe('Ask the Assistant');
    expect(pill.querySelector('.pill-copy small')!.textContent).toBe('Questions, or help');
  });

  it('supports draggable mode keyboard movement (Alt+Arrow)', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.launcher.set('draggable');
    f.detectChanges();
    const launcher = (f.nativeElement as HTMLElement).querySelector('.launcher') as HTMLButtonElement;
    launcher.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true }));
    f.detectChanges();
    expect(f.componentInstance.lastPos?.x).toBe(16);

    launcher.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true }));
    f.detectChanges();
    expect(f.componentInstance.lastPos?.y).toBe(16);
  });

  describe('draggable panel placement (desktop)', () => {
    afterEach(restoreViewport);

    const openWithHeadAt = (key: 'ArrowUp' | 'ArrowDown') => {
      setViewport(1280, 900);
      const f = TestBed.createComponent(Host);
      f.componentInstance.launcher.set('draggable');
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      el.querySelector('.launcher')!.dispatchEvent(new KeyboardEvent('keydown', { key, altKey: true }));
      f.componentInstance.open.set(true);
      f.detectChanges();
      return el.querySelector('.panel') as HTMLElement;
    };

    it('opens downward from a bubble near the top, stacked below it with their right edges lined up', () => {
      const panel = openWithHeadAt('ArrowUp');
      expect(panel.classList).toContain('opens-down');
      // bubble at (1200, 16), 64 tall: the panel starts 12px under it and ends level with its right edge
      expect(panel.style.top).toBe('92px');
      expect(panel.style.right).toBe('16px');
      expect(panel.style.bottom).toBe('');
    });

    it('opens upward from a bubble near the bottom, stacked above it with their right edges lined up', () => {
      const panel = openWithHeadAt('ArrowDown');
      expect(panel.classList).not.toContain('opens-down');
      // bubble at (1200, 820); panel 600 tall (min(600, 900 - 112)) ends 12px above it
      expect(panel.style.top).toBe('208px');
      expect(panel.style.right).toBe('16px');
    });

    it('opens beside a bubble in the middle of the window, where neither stack fits', () => {
      setViewport(1280, 900);
      const f = TestBed.createComponent(Host);
      f.componentInstance.launcher.set('draggable');
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      const launcher = el.querySelector('.launcher')!;
      launcher.dispatchEvent(new PointerEvent('pointerdown', { clientX: 1232, clientY: 852, pointerId: 1 }));
      launcher.dispatchEvent(new PointerEvent('pointermove', { clientX: 1232, clientY: 352, pointerId: 1 }));
      launcher.dispatchEvent(new PointerEvent('pointerup', { clientX: 1232, clientY: 352, pointerId: 1 }));
      f.componentInstance.open.set(true);
      f.detectChanges();
      const panel = el.querySelector('.panel') as HTMLElement;
      // bubble at (1200, 320), opening down: the panel sits to its left (1280 - 1200 + 12) 
      expect(panel.style.right).toBe('92px');
      // level with the bubble's top (320), clamped so the 600px panel stays in the window (900 - 600 - 16)
      expect(panel.style.top).toBe('284px');
    });
  });

  describe('draggable drop-to-dismiss', () => {
    afterEach(restoreViewport);

    // Window 1280 x 900: the bubble starts at (1200, 820); the X drop zone is centred at (640, 844).
    const setup = (dismissible: boolean) => {
      setViewport(1280, 900);
      const f = TestBed.createComponent(Host);
      f.componentInstance.launcher.set('draggable');
      f.componentInstance.dismissible.set(dismissible);
      f.detectChanges();
      return f;
    };
    const dragToX = (f: ReturnType<typeof setup>) => {
      const launcher = (f.nativeElement as HTMLElement).querySelector('.launcher')!;
      launcher.dispatchEvent(new PointerEvent('pointerdown', { clientX: 1232, clientY: 852, pointerId: 1 }));
      launcher.dispatchEvent(new PointerEvent('pointermove', { clientX: 640, clientY: 844, pointerId: 1 }));
      f.detectChanges();
      const dropShown = !!(f.nativeElement as HTMLElement).querySelector('.drop');
      launcher.dispatchEvent(new PointerEvent('pointerup', { clientX: 640, clientY: 844, pointerId: 1 }));
      f.detectChanges();
      return dropShown;
    };

    it('hides the bubble on the X, and opening from the page brings it back to its corner', () => {
      const f = setup(true);
      expect(dragToX(f)).toBe(true);
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('.launcher')).toBeNull();
      expect(f.componentInstance.dismissedCount).toBe(1);

      f.componentInstance.open.set(true);
      f.detectChanges();
      const launcher = el.querySelector('.launcher') as HTMLElement;
      expect(launcher).not.toBeNull();
      expect(launcher.style.left).toBe('1200px');
      expect(launcher.style.top).toBe('820px');
    });

    it('with dismissible off, shows no X and keeps the bubble when dropped there', () => {
      const f = setup(false);
      expect(dragToX(f)).toBe(false);
      expect((f.nativeElement as HTMLElement).querySelector('.launcher')).not.toBeNull();
      expect(f.componentInstance.dismissedCount).toBe(0);
    });
  });

  it('renders typing indicator, quick actions, and sources', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.open.set(true);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const typing = el.querySelector('ui-chat-typing')!;
    expect(typing.getAttribute('role')).toBe('status');
    expect(typing.getAttribute('aria-live')).toBe('polite');
    expect(typing.querySelectorAll('span').length).toBe(3);

    const srcLink = el.querySelector('ui-chat-source a') as HTMLAnchorElement;
    expect(srcLink.getAttribute('href')).toBe('https://example.com/guide');
    expect(el.querySelector('ui-chat-source .plain')!.textContent).toContain('Local note');

    const chips = el.querySelectorAll('ui-chat-actions button');
    expect(chips.length).toBe(2);
    (chips[0] as HTMLButtonElement).click();
    expect(f.componentInstance.picked).toBe('fill');

    f.componentInstance.actionsDisabled.set(true);
    f.detectChanges();
    expect((chips[0] as HTMLButtonElement).disabled).toBe(true);
  });

  it('composer sends trimmed text on Enter, keeps newline on Shift+Enter, and clears', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.open.set(true);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const box = el.querySelector('ui-chat-composer textarea') as HTMLTextAreaElement;
    const send = el.querySelector('ui-chat-composer .send') as HTMLButtonElement;

    expect(box.getAttribute('dir')).toBe('auto');
    expect(send.disabled).toBe(true);

    box.value = '  Hello council  ';
    box.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(send.disabled).toBe(false);

    // Shift+Enter does not submit
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true }));
    expect(f.componentInstance.sent).toEqual([]);

    // Enter submits and clears
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    f.detectChanges();
    expect(f.componentInstance.sent).toEqual(['Hello council']);
    expect(box.value).toBe('');
    expect(send.disabled).toBe(true);
  });

  it('keeps --ui-chat-clearance on the page while its launcher shows, and clears it when it goes', () => {
    const root = document.documentElement.style;
    root.removeProperty('--ui-chat-clearance');
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    TestBed.flushEffects();
    expect(root.getPropertyValue('--ui-chat-clearance')).toBe(UiChatWidget.clearance);
    f.destroy();
    expect(root.getPropertyValue('--ui-chat-clearance')).toBe('');
  });

  it('follows a long reply to the end while the log was showing its newest message, not once scrolled up', async () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.open.set(true);
    f.detectChanges();
    await f.whenStable();
    const log = (f.nativeElement as HTMLElement).querySelector('.log') as HTMLElement;
    let height = 300;
    let top = 0;
    Object.defineProperty(log, 'clientHeight', { get: () => 300 });
    Object.defineProperty(log, 'scrollHeight', { get: () => height });
    Object.defineProperty(log, 'scrollTop', { get: () => top, set: (v: number) => { top = v; } });
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    // A reply much taller than the old 120px margin arrives while the newest message was in view.
    height = 1200;
    log.appendChild(document.createElement('p'));
    await settle();
    expect(top).toBe(1200);
    // Scrolled back up to read: a new message does not pull the log down.
    top = 100;
    log.dispatchEvent(new Event('scroll'));
    height = 1600;
    log.appendChild(document.createElement('p'));
    await settle();
    expect(top).toBe(100);
    expect(log.hasAttribute('uiscrollfade')).toBe(true);
  });
});

describe('ui-chat-widget above a bottom assistance bar', () => {
  it('lifts the launcher by the pinned bar height', () => {
    const css = ((UiChatWidget as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/inset-block-end: calc\(var\(--ui-chat-inset-bottom, var\(--ui-space-6\)\) \+ var\(--[^,]*ui-assistance-bar-height, 0px\)/);
  });
});


describe('draggable bubble resting above a pinned assistance bar', () => {
  afterEach(() => {
    restoreViewport();
    document.documentElement.style.removeProperty('--ui-assistance-bar-height');
  });

  it('rests above the bar, follows its height, and returns to the corner when the bar takes no room', async () => {
    setViewport(390, 844);
    const f = TestBed.createComponent(Host);
    f.componentInstance.launcher.set('draggable');
    f.detectChanges();
    const head = () => (f.nativeElement as HTMLElement).querySelector('.launcher') as HTMLElement;
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      f.detectChanges();
    };
    expect(head().style.top).toBe('764px');
    document.documentElement.style.setProperty('--ui-assistance-bar-height', '170px');
    await settle();
    expect(head().style.top).toBe('594px');
    document.documentElement.style.setProperty('--ui-assistance-bar-height', '0px');
    await settle();
    expect(head().style.top).toBe('764px');
  });
});

@Component({
  imports: [UiChatWidget],
  template: `<ui-chat-widget [(open)]="open" [launcher]="launcher()" [insets]="insets()" [size]="size()" [busy]="busy()" busyLabel="Working on it" launcherLabel="Ask AI" [dismissible]="dismissible()" [closeOnBack]="closeOnBack()" (positionChange)="last = $event" />`,
})
class InsetHost {
  readonly open = signal(false);
  readonly launcher = signal<UiChatLauncher>('draggable');
  readonly insets = signal<UiChatInsets>({});
  readonly size = signal<UiChatLauncherSize>('sm');
  readonly busy = signal(false);
  readonly dismissible = signal(false);
  readonly closeOnBack = signal(false);
  last: UiChatHeadPosition | null = null;
}

describe('ui-chat-widget over an app\'s own bars (0.133)', () => {
  afterEach(restoreViewport);

  const setup = (change: (host: InsetHost) => void = () => undefined, w = 390, h = 844) => {
    setViewport(w, h);
    const f = TestBed.createComponent(InsetHost);
    change(f.componentInstance);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, host: f.componentInstance, el, widget: el.querySelector('ui-chat-widget') as HTMLElement, head: () => el.querySelector('.launcher') as HTMLElement };
  };
  const drag = (head: HTMLElement, from: [number, number], to: [number, number]) => {
    head.dispatchEvent(new PointerEvent('pointerdown', { clientX: from[0], clientY: from[1], pointerId: 1 }));
    head.dispatchEvent(new PointerEvent('pointermove', { clientX: to[0], clientY: to[1], pointerId: 1 }));
    head.dispatchEvent(new PointerEvent('pointerup', { clientX: to[0], clientY: to[1], pointerId: 1 }));
  };

  it('rests inside the insets, at the small size', () => {
    const { head } = setup((x) => x.insets.set({ bottom: 130, side: 10 }));
    expect(head().style.left).toBe('328px'); // 390 - 52 - 10
    expect(head().style.top).toBe('662px'); // 844 - 52 - 130
  });

  it('moves up for a sheet and goes back to where it was left when the sheet closes', () => {
    const { f, host, head } = setup((x) => x.insets.set({ top: 60, bottom: 130, side: 10 }));
    drag(head(), [354, 688], [60, 588]);
    f.detectChanges();
    expect([head().style.left, head().style.top]).toEqual(['10px', '562px']);
    expect(host.last).toEqual({ x: 10, y: 562 });
    host.insets.set({ top: 60, bottom: 500, side: 10 });
    f.detectChanges();
    expect(head().style.top).toBe('292px');
    host.insets.set({ top: 60, bottom: 130, side: 10 });
    f.detectChanges();
    expect(head().style.top).toBe('562px');
  });

  it('can still be dropped on the X, which rises with the bottom inset', () => {
    const { f, el, head } = setup((x) => { x.insets.set({ bottom: 200 }); x.dismissible.set(true); });
    // bubble at (322, 592); the X is centred 56px above the inset: (195, 588)
    drag(head(), [348, 618], [195, 588]);
    f.detectChanges();
    expect(el.querySelector('.launcher')).toBeNull();
  });

  it('cannot be left above the top inset', () => {
    const { f, head } = setup((x) => x.insets.set({ top: 60, bottom: 130, side: 10 }));
    drag(head(), [354, 688], [354, 5]);
    f.detectChanges();
    expect(head().style.top).toBe('60px');
  });

  it('stays on its side when the window changes size', () => {
    const { f, head } = setup();
    expect(head().style.left).toBe('322px');
    setViewport(844, 390);
    window.dispatchEvent(new Event('resize'));
    f.detectChanges();
    expect([head().style.left, head().style.top]).toEqual(['776px', '322px']);
  });

  it('rests on the left in a right-to-left page: position "end" is logical (Dhivehi mirrors it)', () => {
    const root = document.documentElement;
    root.setAttribute('dir', 'rtl');
    try {
      const { head } = setup();
      expect([head().style.left, head().style.top]).toEqual(['16px', '776px']);
    } finally {
      root.removeAttribute('dir');
    }
    // And on the right again in a left-to-right page.
    TestBed.resetTestingModule();
    const { head } = setup();
    expect(head().style.left).toBe('322px');
  });

  it('slides the draggable head off its side while the page scrolls down on a phone, never mid-drag', () => {
    const { f, widget } = setup();
    const root = document.documentElement;
    Object.defineProperty(root, 'scrollHeight', { configurable: true, value: 5000 });
    const scrollTo = (y: number) => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
      window.dispatchEvent(new Event('scroll'));
      f.detectChanges();
    };
    try {
      scrollTo(400);
      expect(widget.classList).toContain('tucked');
      expect(widget.classList).not.toContain('head-left');
      scrollTo(300);
      expect(widget.classList).not.toContain('tucked');
    } finally {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
      delete (root as unknown as Record<string, unknown>)['scrollHeight'];
    }
    const css = ((UiChatWidget as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join('\n')
      .replace(/\[_ng(content|host)-%COMP%\]/g, '')
      .replace(/\s+/g, ' ');
    const phone = css.slice(css.indexOf('@media (max-width: 600px)'));
    expect(phone).toMatch(/tucked\.drag-mode[^{]*\.launcher:not\(:focus-visible\):not\(\.dragging\) \{ transform: translateX\(calc\(100% \+ var\(--ui-space-4\)\)\); opacity: 0;/);
    expect(phone).toMatch(/tucked\.drag-mode\.head-left[^{]*\{ transform: translateX\(calc\(-100% - var\(--ui-space-4\)\)\); \}/);
  });

  it('measures the window again when the page itself changes size, with no resize event (a phone page laid out wider at first)', () => {
    const real = globalThis.ResizeObserver;
    const watched = new Map<Element, () => void>();
    globalThis.ResizeObserver = class {
      constructor(private run: () => void) {}
      observe(target: Element) { watched.set(target, this.run); }
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      setViewport(669, 1448);
      const f = TestBed.createComponent(InsetHost);
      f.detectChanges();
      const head = () => (f.nativeElement as HTMLElement).querySelector('.launcher') as HTMLElement;
      expect(head().style.left).toBe('601px');
      expect(watched.has(document.documentElement)).toBe(true);
      setViewport(390, 844);
      watched.get(document.documentElement)!();
      f.detectChanges();
      expect([head().style.left, head().style.top]).toEqual(['322px', '776px']);
    } finally {
      globalThis.ResizeObserver = real;
    }
  });

  it('docked: the insets place it and shorten the panel to fit above the bubble', () => {
    const { f, host, widget } = setup((x) => { x.launcher.set('floating'); }, 1280, 720);
    const css = ((UiChatWidget as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/inset-block-end: calc\(var\(--ui-chat-inset-bottom, var\(--ui-space-6\)\)/);
    expect(css).toMatch(/inset-inline-end: calc\(var\(--ui-chat-inset-side, var\(--ui-space-6\)\)/);
    expect(css).toMatch(/height: min\(600px, calc\(100dvh - 112px - var\(--ui-chat-panel-trim, 0px\)\)\)/);
    host.insets.set({ top: 72, bottom: 300, side: 12 });
    f.detectChanges();
    expect(widget.style.getPropertyValue('--ui-chat-inset-bottom')).toBe('300px');
    expect(widget.style.getPropertyValue('--ui-chat-inset-side')).toBe('12px');
    // 112 + 324 = 436 = 72 above + 12 gap + 52 bubble + 300 below
    expect(widget.style.getPropertyValue('--ui-chat-panel-trim')).toBe('324px');
  });

  it('changes nothing for a chat that sets none of this', () => {
    const { widget } = setup((x) => { x.launcher.set('floating'); x.size.set('md'); });
    expect(widget.style.getPropertyValue('--ui-chat-inset-bottom')).toBe('');
    expect(widget.style.getPropertyValue('--ui-chat-inset-side')).toBe('');
    expect(widget.style.getPropertyValue('--ui-chat-panel-trim')).toBe('0px');
    expect(widget.classList).not.toContain('sm');
  });

  it('keeps the newest message in view when the log gets shorter, unless the person scrolled up', async () => {
    const real = globalThis.ResizeObserver;
    let fire = () => undefined as void;
    globalThis.ResizeObserver = class {
      constructor(run: () => void) { fire = run; }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      const { f, host, el } = setup();
      host.open.set(true);
      f.detectChanges();
      await f.whenStable();
      const log = el.querySelector('.log') as HTMLElement;
      let top = 0;
      Object.defineProperty(log, 'clientHeight', { get: () => 300 });
      Object.defineProperty(log, 'scrollHeight', { get: () => 1200 });
      Object.defineProperty(log, 'scrollTop', { get: () => top, set: (v: number) => { top = v; } });
      fire();
      await Promise.resolve();
      expect(top).toBe(1200);
      top = 100;
      log.dispatchEvent(new Event('scroll'));
      fire();
      await Promise.resolve();
      expect(top).toBe(100);
    } finally {
      globalThis.ResizeObserver = real;
    }
  });

  it('closes from its round picture as well as from the arrow', () => {
    const { f, host, el } = setup();
    host.open.set(true);
    f.detectChanges();
    (el.querySelector('.avatar') as HTMLElement).click();
    f.detectChanges();
    expect(host.open()).toBe(false);
  });

  it('closes on Back only when asked to', async () => {
    const settle = async (f: { detectChanges(): void }) => { f.detectChanges(); await new Promise((r) => setTimeout(r, 40)); f.detectChanges(); };
    const { f, host } = setup();
    const push = vi.spyOn(window.history, 'pushState');
    host.open.set(true);
    await settle(f);
    expect(push).not.toHaveBeenCalled();
    host.closeOnBack.set(true);
    await settle(f);
    expect(push).toHaveBeenCalledTimes(1);
    push.mockRestore();
    window.history.back();
    await settle(f);
    await settle(f);
    expect(host.open()).toBe(false);
  });

  it('draws its icons: the bubble, the avatar and the way to close it', () => {
    const { f, host, el } = setup();
    expect(el.querySelector('.launcher path[stroke-width]')).not.toBeNull();
    host.open.set(true);
    f.detectChanges();
    expect(el.querySelector('.avatar path[stroke-width]')).not.toBeNull();
    expect(el.querySelector('header .icon path[stroke-width]')).not.toBeNull();
    // tokens.css colours every icon for the page; on the filled circles that is too dark to see.
    const css = ((UiChatWidget as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/\.launcher\S*\s+hugeicons-icon[^{]*\.avatar\S*\s+hugeicons-icon[^{]*\{\s*color: inherit/);
  });

  it('turns a ring and says so while the assistant works with the chat closed', () => {
    const { f, host, el, head } = setup();
    expect(el.querySelector('.ring')).toBeNull();
    expect(head().getAttribute('aria-label')).toBe('Ask AI');
    host.busy.set(true);
    f.detectChanges();
    expect(el.querySelector('.ring')!.getAttribute('aria-hidden')).toBe('true');
    expect(head().getAttribute('aria-label')).toBe('Ask AI, Working on it');
    host.open.set(true);
    f.detectChanges();
    expect(el.querySelector('.ring')).toBeNull();
    expect(head().getAttribute('aria-label')).toBe('Ask AI');
  });
});

@Component({
  imports: [UiChatWidget],
  template: `
    <ui-chat-widget
      [(open)]="open"
      [unread]="2"
      [launcher]="launcher()"
      [position]="position()"
      [insets]="insets()"
      [teaser]="teaser()"
      [preview]="preview()"
      [previewId]="previewId()"
      [previewDuration]="duration()"
      launcherLabel="Open chat"
      (previewClosed)="closed.push($event)"
    />
  `,
})
class PreviewHost {
  readonly open = signal(false);
  readonly launcher = signal<UiChatLauncher>('floating');
  readonly position = signal<UiChatPosition>('end');
  readonly insets = signal<UiChatInsets>({});
  readonly teaser = signal('');
  readonly preview = signal<string | null>(null);
  readonly previewId = signal<number | null>(null);
  readonly duration = signal(6000);
  readonly closed: UiChatPreviewCloseReason[] = [];
}

describe('ui-chat-widget message preview (0.135)', () => {
  let f: ComponentFixture<PreviewHost>;
  let el: HTMLElement;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s);
  const set = (fn: (h: PreviewHost) => void) => {
    fn(f.componentInstance);
    f.detectChanges();
  };
  const pass = (ms: number) => {
    vi.advanceTimersByTime(ms);
    f.detectChanges();
  };
  /** Up and readable: not merely still fading out. */
  const shown = () => (q('.preview-slot:not(.leaving) .preview-text')?.textContent ?? '').trim();
  const badge = () => q('.badge')?.textContent?.trim() ?? '';
  const pointer = (target: HTMLElement, type: string, x = 0, y = 0) =>
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));

  beforeEach(() => {
    vi.useFakeTimers();
    setViewport(1000, 800);
    f = TestBed.createComponent(PreviewHost);
    document.body.appendChild(f.nativeElement);
    el = f.nativeElement;
    f.detectChanges();
  });
  afterEach(() => {
    f.destroy();
    el.remove();
    vi.useRealTimers();
    restoreViewport();
  });

  it('shows a new message beside the launcher in place of the badge, then leaves the badge', () => {
    expect(q('.preview')).toBeNull();
    expect(badge()).toBe('2');
    set((h) => h.preview.set('  Your permit is ready  '));
    expect(shown()).toBe('Your permit is ready');
    expect(q('.preview-text')!.getAttribute('dir')).toBe('auto');
    expect(badge()).toBe('');
    pass(5900);
    expect(shown()).toBe('Your permit is ready');
    pass(100);
    // The badge comes in while the bubble is still fading.
    expect(shown()).toBe('');
    expect(q('.leaving .preview')).not.toBeNull();
    expect(badge()).toBe('2');
    pass(400);
    expect(q('.preview')).toBeNull();
    expect(f.componentInstance.closed).toEqual(['timeout']);
  });

  it('follows previewDuration, and 0 keeps it until it is dismissed', () => {
    set((h) => (h.duration.set(1000), h.preview.set('One')));
    pass(1000);
    expect(shown()).toBe('');
    set((h) => (h.duration.set(0), h.preview.set('Two')));
    pass(60_000);
    expect(shown()).toBe('Two');
  });

  it('shows the same words again for a new previewId, or after null, but not for nothing new', () => {
    set((h) => (h.preview.set('Hi'), h.previewId.set(1)));
    pass(7000);
    set((h) => h.preview.set('Hi'));
    expect(shown()).toBe('');
    set((h) => h.previewId.set(2));
    expect(shown()).toBe('Hi');
    pass(7000);
    set((h) => h.preview.set(null));
    set((h) => h.preview.set('Hi'));
    expect(shown()).toBe('Hi');
  });

  it('a second message takes the first one\'s place with a full stay of its own', () => {
    set((h) => h.preview.set('One'));
    pass(5000);
    set((h) => h.preview.set('Two'));
    pass(5000);
    expect(shown()).toBe('Two');
    pass(1000);
    expect(shown()).toBe('');
    expect(f.componentInstance.closed).toEqual(['timeout']);
  });

  it('null takes it away without previewClosed', () => {
    set((h) => h.preview.set('One'));
    set((h) => h.preview.set(null));
    expect(shown()).toBe('');
    pass(10_000);
    expect(q('.preview')).toBeNull();
    expect(f.componentInstance.closed).toEqual([]);
  });

  it('opens the chat when pressed, named after both, and is gone at once', () => {
    set((h) => h.preview.set('Hello'));
    const open = q('.preview-open')!;
    expect(open.getAttribute('aria-label')).toBe('Open chat: Hello');
    open.click();
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(true);
    expect(q('.preview')).toBeNull();
    expect(f.componentInstance.closed).toEqual(['opened']);
  });

  it('is not shown for a message that arrives while the chat is open, then or later', () => {
    set((h) => h.open.set(true));
    set((h) => h.preview.set('Hello'));
    expect(q('.preview')).toBeNull();
    set((h) => h.open.set(false));
    pass(100);
    expect(q('.preview')).toBeNull();
    expect(f.componentInstance.closed).toEqual([]);
  });

  it('its named close button and Escape dismiss it to the badge and give the focus to the launcher', () => {
    for (const how of ['press', 'escape']) {
      set((h) => (h.preview.set('Hello'), h.previewId.update((n) => (n ?? 0) + 1)));
      const close = q('.preview-close')!;
      expect(close.getAttribute('aria-label')).toBe('Dismiss the message');
      expect(close.querySelector('path[stroke]')).not.toBeNull();
      close.focus();
      if (how === 'press') close.click();
      else close.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      f.detectChanges();
      expect(shown()).toBe('');
      expect(badge()).toBe('2');
      expect(f.componentInstance.open()).toBe(false);
      expect(document.activeElement).toBe(q('.launcher'));
      pass(400);
    }
    expect(f.componentInstance.closed).toEqual(['dismissed', 'dismissed']);
  });

  it('hover and focus stop the clock, which goes on when both are gone', () => {
    set((h) => h.preview.set('Hello'));
    pass(4000);
    const box = q('.preview')!;
    pointer(box, 'pointerenter');
    pass(20_000);
    expect(shown()).toBe('Hello');
    q('.preview-open')!.focus();
    pointer(box, 'pointerleave');
    pass(20_000);
    expect(shown()).toBe('Hello');
    q('.preview-open')!.blur();
    pass(1900);
    expect(shown()).toBe('Hello');
    pass(100);
    expect(shown()).toBe('');
  });

  it('let go near its end, it still stays a second', () => {
    set((h) => h.preview.set('Hello'));
    pass(5990);
    pointer(q('.preview')!, 'pointerenter');
    pass(3000);
    pointer(q('.preview')!, 'pointerleave');
    pass(900);
    expect(shown()).toBe('Hello');
    pass(100);
    expect(shown()).toBe('');
  });

  it('is announced through a status that was already there, and only while it is up', () => {
    const status = q('[role=status]')!;
    expect(status.textContent).toBe('');
    set((h) => h.preview.set('Hello'));
    expect(q('[role=status]')).toBe(status);
    expect(status.textContent).toBe('Hello');
    expect(q('.preview')!.closest('[role=status], [aria-live]')).toBeNull();
    pass(6000);
    expect(status.textContent).toBe('');
  });

  it('wins over the teaser, which is back afterwards', () => {
    set((h) => h.teaser.set('Ask me'));
    expect(q('.teaser')).not.toBeNull();
    set((h) => h.preview.set('Hello'));
    expect(q('.teaser')).toBeNull();
    pass(6400);
    expect(q('.teaser')).not.toBeNull();
  });

  it('draggable: on the side with room, inside the insets, hidden and held during a drag', () => {
    set((h) => (h.launcher.set('draggable'), h.insets.set({ bottom: 100, side: 20 }), h.preview.set('Hello')));
    const slot = () => q('.preview-slot')!;
    // The bubble: x 1000 - 20 - 64 = 916, y 800 - 100 - 64 = 636.
    expect(slot().style.right).toBe('96px');
    expect(slot().style.left).toBe('');
    expect(slot().style.bottom).toBe('100px');
    expect(slot().style.maxWidth).toBe('260px');
    pass(3000);

    const launcher = q('.launcher')!;
    pointer(launcher, 'pointerdown', 940, 660);
    pointer(launcher, 'pointermove', 200, 100);
    f.detectChanges();
    expect(q('.preview')).toBeNull();
    expect(q('[role=status]')!.textContent).toBe('Hello');
    pass(20_000);
    pointer(launcher, 'pointerup', 200, 100);
    f.detectChanges();
    // Now at the left, in the upper half.
    expect(slot().classList).toContain('beside-left');
    expect(slot().classList).toContain('hangs');
    expect(slot().style.left).toBe(`${20 + 64 + 12}px`);
    expect(slot().style.right).toBe('');
    expect(slot().style.top).toBe('76px');
    pass(2900);
    expect(shown()).toBe('Hello');
    pass(100);
    expect(shown()).toBe('');
  });

  it('draggable at 320 wide: no wider than the room between the bubble and the far inset', () => {
    setViewport(320, 640);
    window.dispatchEvent(new Event('resize'));
    set((h) => (h.launcher.set('draggable'), h.preview.set('Hello')));
    expect(q('.preview-slot')!.style.maxWidth).toBe(`${320 - 16 - 64 - 12 - 16}px`);
  });
});
