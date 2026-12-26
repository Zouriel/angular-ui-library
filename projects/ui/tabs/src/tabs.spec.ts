import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { UiScrollFade } from '@zouriel/ui/behaviors';
import type { IconSvgObject } from '@hugeicons/angular';
import { UiTab, UiTabs } from './tabs';

const ICON: IconSvgObject = [
  ['path', { d: 'M0 0h24v24H0z', key: 'k' }],
] as unknown as IconSvgObject;

@Component({
  imports: [UiTabs, UiTab],
  template: `
    <ui-tabs label="Events">
      <ui-tab label="Home" [icon]="icon" [iconOnly]="true">home panel</ui-tab>
      <ui-tab label="Received" [icon]="icon">received panel</ui-tab>
      <ui-tab label="Hosting">hosting panel</ui-tab>
    </ui-tabs>
  `,
})
class Host {
  icon = ICON;
}

describe('UiTabs icons', () => {
  function tabs() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ];
  }

  it('an icon-only tab draws the icon, hides the text and keeps the label as its name and tooltip', () => {
    const [home] = tabs();
    expect(home.querySelector('hugeicons-icon')).not.toBeNull();
    expect(home.querySelector('.tab__label')).toBeNull();
    expect(home.getAttribute('aria-label')).toBe('Home');
    expect(home.getAttribute('title')).toBe('Home');
  });

  it('a tab with an icon and no iconOnly shows both, named by its text', () => {
    const [, received] = tabs();
    expect(received.querySelector('hugeicons-icon')).not.toBeNull();
    expect(received.querySelector('.tab__label')?.textContent?.trim()).toBe('Received');
    expect(received.getAttribute('aria-label')).toBeNull();
  });

  it('a plain tab is unchanged', () => {
    const [, , hosting] = tabs();
    expect(hosting.querySelector('hugeicons-icon')).toBeNull();
    expect(hosting.textContent?.trim()).toBe('Hosting');
  });
});

@Component({
  imports: [UiTabs, UiTab],
  template: `
    <ui-tabs label="Portfolio">
      <ui-tab label="Page">page</ui-tab>
      <ui-tab label="Enquiries" [badge]="unread" [badgeLabel]="unread ? unread + ' new' : undefined"
        >enquiries</ui-tab
      >
      <ui-tab label="Inbox" [icon]="icon" [iconOnly]="true" [badge]="2">inbox</ui-tab>
    </ui-tabs>
  `,
})
class BadgeHost {
  icon = ICON;
  unread: number | null = 3;
}

describe('UiTab badge (0.79.0)', () => {
  function render(unread: number | null) {
    const fixture = TestBed.createComponent(BadgeHost);
    fixture.componentInstance.unread = unread;
    fixture.detectChanges();
    return [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ];
  }

  it('shows the count after the label; screen readers hear badgeLabel instead of the bare number', () => {
    const [page, enquiries] = render(3);
    expect(page.querySelector('.tab__badge')).toBeNull();
    const badge = enquiries.querySelector('.tab__badge')!;
    expect(badge.textContent?.trim()).toBe('3');
    expect(badge.getAttribute('aria-hidden')).toBe('true');
    expect(enquiries.querySelector('.tab__sr')?.textContent?.trim()).toBe('3 new');
    expect(enquiries.textContent).toContain('Enquiries');
  });

  it('shows nothing for 0 or null', () => {
    expect(render(0)[1].querySelector('.tab__badge')).toBeNull();
    expect(render(null)[1].querySelector('.tab__badge')).toBeNull();
  });

  it('an icon-only tab puts the count into its name', () => {
    const inbox = render(3)[2];
    expect(inbox.querySelector('.tab__badge')?.textContent?.trim()).toBe('2');
    expect(inbox.getAttribute('aria-label')).toBe('Inbox, 2');
  });
});

@Component({
  imports: [UiTabs, UiTab],
  template: `
    <ui-tabs [align]="align()" label="Albums">
      <ui-tab label="Ceremony" />
      <ui-tab label="Reception" />
      <ui-tab label="Portraits" />
    </ui-tabs>
  `,
})
class StripOnlyHost {
  readonly align = signal<'start' | 'center'>('center');
}

describe('UiTabs align & strip-only mode', () => {
  const css = () =>
    ((UiTabs as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');

  it('adds .center class when align="center" with logical auto-margin centering rules', () => {
    const fixture = TestBed.createComponent(StripOnlyHost);
    fixture.detectChanges();
    const tablist = (fixture.nativeElement as HTMLElement).querySelector('.tablist') as HTMLElement;
    expect(tablist.classList.contains('center')).toBe(true);
    expect(css()).toMatch(
      /\.tablist\.center[^{]*\.tab[^{]*:first-child[^{]*\{[^}]*margin-inline-start:\s*auto/,
    );
    expect(css()).toMatch(
      /\.tablist\.center[^{]*\.tab[^{]*:last-child[^{]*\{[^}]*margin-inline-end:\s*auto/,
    );

    fixture.componentInstance.align.set('start');
    fixture.detectChanges();
    expect(tablist.classList.contains('center')).toBe(false);
  });

  it('collapses panel margin and hides empty tabpanels in strip-only mode, while keeping panels when present', () => {
    const stripFixture = TestBed.createComponent(StripOnlyHost);
    stripFixture.detectChanges();
    stripFixture.detectChanges();
    const stripEl = stripFixture.nativeElement as HTMLElement;
    const stripTablist = stripEl.querySelector('.tablist') as HTMLElement;
    expect(stripTablist.classList.contains('strip-only')).toBe(true);
    expect(css()).toMatch(/\.tablist\.strip-only[^{]*\{[^}]*margin-bottom:\s*0/);
    const stripPanels = [...stripEl.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
    expect(stripPanels.every((p) => p.hidden)).toBe(true);
    const stripTab = stripEl.querySelector<HTMLButtonElement>('[role="tab"]')!;
    expect(stripTab.getAttribute('aria-controls')).toBeNull();

    const fullFixture = TestBed.createComponent(Host);
    fullFixture.detectChanges();
    const fullEl = fullFixture.nativeElement as HTMLElement;
    expect(fullEl.querySelector('.tablist')!.classList.contains('strip-only')).toBe(false);
    expect(
      fullEl.querySelector<HTMLButtonElement>('[role="tab"]')!.getAttribute('aria-controls'),
    ).not.toBeNull();
  });
});

@Component({
  imports: [UiTabs, UiTab],
  template: `
    <ui-tabs
      [appearance]="appearance()"
      [align]="align()"
      [selectedIndex]="selected()"
      (selectedIndexChange)="selected.set($event)"
      label="Albums"
    >
      <ui-tab label="Ceremony" />
      <ui-tab label="Reception" />
      <ui-tab label="A very long portraits album label that cannot fit" />
    </ui-tabs>
  `,
})
class GlowHost {
  readonly appearance = signal<'line' | 'glow' | 'pill'>('glow');
  readonly align = signal<'start' | 'center' | 'fill'>('fill');
  readonly selected = signal(0);
}

describe('UiTabs glow appearance & fill alignment', () => {
  const css = () =>
    ((UiTabs as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');

  function make() {
    const fixture = TestBed.createComponent(GlowHost);
    fixture.detectChanges();
    return fixture;
  }

  it('keeps line as the default appearance and does not render a glow', () => {
    const fixture = make();
    fixture.componentInstance.appearance.set('line');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.tab-glow')).toBeNull();
    expect(el.querySelector('.tablist')!.classList.contains('glow')).toBe(false);
  });

  it('glow removes both lines and moves one soft indicator to the selected tab', () => {
    const fixture = make();
    const el = fixture.nativeElement as HTMLElement;
    const list = el.querySelector('.tablist') as HTMLElement;
    const tabs = [...el.querySelectorAll<HTMLElement>('.tab')];
    tabs.forEach((tab, i) => {
      Object.defineProperty(tab, 'offsetLeft', { configurable: true, value: i * 100 });
      Object.defineProperty(tab, 'offsetWidth', { configurable: true, value: 100 });
    });

    fixture.componentInstance.selected.set(1);
    fixture.detectChanges();
    const glow = el.querySelector<HTMLElement>('.tab-glow')!;
    expect(list.classList.contains('glow')).toBe(true);
    expect(el.querySelectorAll('.tab-glow').length).toBe(1);
    expect(glow.style.transform).toBe('translateX(100px)');
    expect(glow.style.width).toBe('100px');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');

    tabs[2].click();
    fixture.detectChanges();
    expect(glow.style.transform).toBe('translateX(200px)');
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(css()).toMatch(/\.tablist\.glow[^{}]*\{[^}]*border-bottom:\s*none/);
    expect(css()).toMatch(
      /\.tablist\.glow[^{}]*\.tab[^{}]*\{[^}]*border-bottom-color:\s*transparent/,
    );
    expect(css()).toMatch(/\.tab-glow[^{}]*\{[^}]*radial-gradient[^}]*transition:[^}]*transform/);
    expect(css()).toMatch(
      /prefers-reduced-motion:\s*reduce[^{}]*\{[^}]*\.tab-glow[^{}]*\{[^}]*transition:\s*none/,
    );
  });

  it('fill gives every tab an equal flex share and truncates long labels', () => {
    const fixture = make();
    const list = (fixture.nativeElement as HTMLElement).querySelector('.tablist') as HTMLElement;
    expect(list.classList.contains('fill')).toBe(true);
    expect(css()).toMatch(/\.tablist\.fill[^{}]*\.tab[^{}]*\{[^}]*flex:\s*1 1 0/);
    expect(css()).toMatch(
      /\.tablist\.fill[^{}]*\.tab__label[^{}]*\{[^}]*text-overflow:\s*ellipsis/,
    );
    fixture.componentInstance.align.set('start');
    fixture.detectChanges();
    expect(list.classList.contains('fill')).toBe(false);
  });
});

@Component({
  imports: [UiTabs, UiTab],
  template: `<ui-tabs appearance="pill" label="Queues">
    <ui-tab label="Mine" [badge]="6" [badgeLabel]="'6 assigned'" />
    <ui-tab label="Unassigned" [badge]="3" />
    <ui-tab label="All open" [badge]="38" />
  </ui-tabs>`,
})
class PillHost {}

describe('UiTabs pill appearance', () => {
  const css = () =>
    ((UiTabs as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join('\n')
      .replace(/\[_ng(?:host|content)-%COMP%\]/g, '');

  it('adds the pill class, wraps tabs, and uses a full-radius bordered selected tab', () => {
    const fixture = TestBed.createComponent(PillHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const list = el.querySelector('.tablist')!;
    expect(list.classList.contains('pill')).toBe(true);
    expect(css()).toMatch(
      /\.tablist\.pill[^{}]*\{[^}]*gap:\s*var\(--ui-space-2\)[^}]*border-bottom:\s*none[^}]*flex-wrap:\s*wrap/,
    );
    expect(css()).toMatch(
      /\.tablist\.pill[^{}]*\.tab[^{}]*\{[^}]*1\.5px solid var\(--ui-color-border\)[^}]*border-radius:\s*var\(--ui-radius-pill\)/,
    );
    expect(css()).toMatch(
      /\.tablist\.pill[^{}]*\.tab\[aria-selected=true\][^{}]*\{[^}]*background:\s*var\(--ui-color-primary\)[^}]*color:\s*var\(--ui-color-primary-contrast\)/,
    );
  });

  it('renders pill badges as plain parenthesized counts without changing the accessible name', () => {
    const fixture = TestBed.createComponent(PillHost);
    fixture.detectChanges();
    const [mine, , all] = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ];
    expect(mine.textContent).toContain('Mine (6)');
    expect(all.textContent).toContain('All open (38)');
    expect(mine.querySelector('.tab__badge-pair')?.getAttribute('aria-hidden')).toBe('true');
    expect(mine.querySelector('.tab__sr')?.textContent?.trim()).toBe('6 assigned');
  });

  it('keeps roving tabindex and arrow selection in pill mode', () => {
    const fixture = TestBed.createComponent(PillHost);
    fixture.detectChanges();
    const buttons = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ];
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(buttons[1].getAttribute('aria-selected')).toBe('true');
    expect(buttons[0].tabIndex).toBe(-1);
    expect(buttons[1].tabIndex).toBe(0);
  });
});

describe('UiTabs on a phone', () => {
  it('fades the tab strip at an edge with more tabs past it, so a cut tab reads as swipe for more', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const strip = (fixture.nativeElement as HTMLElement).querySelector('.tablist')!;
    expect(strip.hasAttribute('uiscrollfade')).toBe(true);
  });
});

describe('ui-tabs pill hover', () => {
  it('keeps a hovered selected pill filled: the hover fill applies to unselected pills only', () => {
    const css = ((UiTabs as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/\.tab[^{,]*:hover:not\(:disabled\):not\(\[aria-selected=["']?true["']?\]\)[^{]*\{\s*background: var\(--[^)]*ui-color-surface-hover\)/);
    expect(css).not.toMatch(/\.pill[^{,]*\.tab[^{,]*:hover:not\(:disabled\)\s*\{/);
  });
});


@Component({
  imports: [UiTabs, UiTab],
  template: `
    <ui-tabs label="Sections" [appearance]="appearance()" [scrollButtons]="buttons()">
      <ui-tab label="Overview" />
      <ui-tab label="Applications" />
      <ui-tab label="Payments" />
      <ui-tab label="Documents" />
    </ui-tabs>
  `,
})
class ScrollHost {
  appearance = signal<'line' | 'glow' | 'pill'>('line');
  buttons = signal(true);
}

describe('UiTabs scroll buttons', () => {
  function setup() {
    const fixture = TestBed.createComponent(ScrollHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const fade = fixture.debugElement.query(By.directive(UiScrollFade)).injector.get(UiScrollFade);
    const strip = el.querySelector('.tablist') as HTMLElement;
    return { fixture, el, fade, strip };
  }

  it('shows a button only on an edge with tabs past it, and none while everything fits', () => {
    const { fixture, el, fade } = setup();
    expect(el.querySelectorAll('.scroll-btn').length).toBe(0);
    fade.more.set({ start: false, end: true });
    fixture.detectChanges();
    expect(el.querySelector('.scroll-btn.end')).not.toBeNull();
    expect(el.querySelector('.scroll-btn.start')).toBeNull();
    fade.more.set({ start: true, end: true });
    fixture.detectChanges();
    expect(el.querySelectorAll('.scroll-btn').length).toBe(2);
  });

  it('keeps the buttons out of the tab order and the accessibility tree, and scrolls the strip by most of its width', () => {
    const { fixture, el, fade, strip } = setup();
    fade.more.set({ start: true, end: true });
    fixture.detectChanges();
    const calls: ScrollToOptions[] = [];
    strip.scrollBy = ((o: ScrollToOptions) => calls.push(o)) as typeof strip.scrollBy;
    Object.defineProperty(strip, 'clientWidth', { value: 300 });
    const end = el.querySelector('.scroll-btn.end') as HTMLButtonElement;
    expect(end.getAttribute('tabindex')).toBe('-1');
    expect(end.getAttribute('aria-hidden')).toBe('true');
    end.click();
    (el.querySelector('.scroll-btn.start') as HTMLButtonElement).click();
    expect(calls.map((c) => c.left)).toEqual([240, -240]);
  });

  it('draws none for wrapping pill tabs or with scrollButtons off', () => {
    const { fixture, el, fade } = setup();
    fade.more.set({ start: true, end: true });
    fixture.componentInstance.appearance.set('pill');
    fixture.detectChanges();
    expect(el.querySelectorAll('.scroll-btn').length).toBe(0);
    fixture.componentInstance.appearance.set('line');
    fixture.componentInstance.buttons.set(false);
    fixture.detectChanges();
    expect(el.querySelectorAll('.scroll-btn').length).toBe(0);
  });
});

@Component({
  imports: [UiTabs, UiTab],
  template: `
    <ui-tabs label="Assistant">
      <ui-tab label="Chat" controls="the-chat" />
      <ui-tab label="Pictures" [busy]="busy()" />
      <ui-tab label="Notes" [icon]="icon" [iconOnly]="true" [badge]="2" [busy]="busy()" busyLabel="Drawing" />
    </ui-tabs>
  `,
})
class BusyHost {
  icon = ICON;
  readonly busy = signal(true);
}

describe('UiTab busy and controls (0.145.0)', () => {
  it('turns a ring after the label and says so, until the work is done', () => {
    const fixture = TestBed.createComponent(BusyHost);
    fixture.detectChanges();
    const [chat, pictures, notes] = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role="tab"]');
    expect(chat.querySelector('.tab__busy')).toBeNull();
    expect(pictures.querySelector('.tab__busy')!.getAttribute('aria-hidden')).toBe('true');
    expect(pictures.querySelector('.tab__sr')!.textContent).toBe('Working');
    expect(notes.getAttribute('aria-label')).toBe('Notes, 2, Drawing');
    fixture.componentInstance.busy.set(false);
    fixture.detectChanges();
    expect(pictures.querySelector('.tab__busy, .tab__sr')).toBeNull();
    expect(notes.getAttribute('aria-label')).toBe('Notes, 2');
  });

  it('points at a panel kept outside the tabs', () => {
    const fixture = TestBed.createComponent(BusyHost);
    fixture.detectChanges();
    const [chat, pictures] = (fixture.nativeElement as HTMLElement).querySelectorAll('[role="tab"]');
    expect(chat.getAttribute('aria-controls')).toBe('the-chat');
    expect(pictures.hasAttribute('aria-controls')).toBe(false);
  });
});
