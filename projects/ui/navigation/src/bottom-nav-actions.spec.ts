import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UiBottomNav, type UiBottomNavActionEvent, type UiBottomNavItem } from './bottom-nav';

@Component({
  imports: [UiBottomNav],
  template: `<ui-bottom-nav [items]="items()" [(active)]="active" [floating]="floating()" label="Main" (action)="chosen.push($event)" /><button id="other">Other</button>`,
})
class Host {
  active = signal('feed');
  floating = signal(false);
  chosen: UiBottomNavActionEvent[] = [];
  items = signal<UiBottomNavItem[]>([
    { label: 'Feed', value: 'feed' },
    { label: 'New', value: 'new', actions: [
      { label: 'Event', value: 'event', description: 'Invitations and an album' },
      { label: 'Album', value: 'album' },
    ] },
    { label: 'Me', value: 'me' },
  ]);
}

const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));

describe('UiBottomNav actions', () => {
  let f: ReturnType<typeof TestBed.createComponent<Host>>;
  let el: HTMLElement;
  const item = (label: string) => Array.from(el.querySelectorAll<HTMLElement>('.item')).find((b) => b.textContent?.includes(label))!;
  const options = () => Array.from(el.querySelectorAll<HTMLElement>('[role=menuitem]'));
  const menu = () => el.querySelector<HTMLElement>('[role=menu]');
  const isOpen = () => item('New').getAttribute('aria-expanded') === 'true';
  const settle = async (ms = 30) => { f.detectChanges(); await wait(ms); f.detectChanges(); };
  /** The spring has come to rest and what it drew is gone. */
  const closed = async () => { for (let i = 0; i < 60 && menu(); i++) await settle(20); };
  const open = async () => { item('New').focus(); item('New').click(); await settle(); };
  const key = (k: string) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const press = (t: Element) => {
    for (const type of ['pointerdown', 'pointerup']) t.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    t.dispatchEvent(click);
    return click;
  };

  beforeEach(async () => {
    window.history.pushState({ page: 'before' }, '', '#before');
    window.history.pushState({ page: 'here' }, '', '#here');
    f = TestBed.createComponent(Host);
    el = f.nativeElement;
    document.body.appendChild(el);
    await settle();
  });
  afterEach(async () => { f.destroy(); el.remove(); await wait(); });

  it('is a menu button only when it has actions', () => {
    expect(item('New').getAttribute('aria-haspopup')).toBe('menu');
    expect(item('New').getAttribute('aria-expanded')).toBe('false');
    expect(item('Feed').hasAttribute('aria-haspopup')).toBe(false);
    expect(item('Feed').hasAttribute('aria-expanded')).toBe(false);
  });

  it('opens without navigating, focuses the first choice and names everything', async () => {
    await open();
    expect(isOpen()).toBe(true);
    expect(f.componentInstance.active()).toBe('feed');
    expect(menu()!.getAttribute('aria-label')).toBe('New');
    expect(item('New').getAttribute('aria-controls')).toBe(menu()!.id);
    expect(options().map((o) => o.getAttribute('aria-label'))).toEqual(['Event', 'Album']);
    expect(document.getElementById(options()[0].getAttribute('aria-describedby')!)!.textContent).toBe('Invitations and an album');
    expect(options()[1].hasAttribute('aria-describedby')).toBe(false);
    expect(document.activeElement).toBe(options()[0]);
  });

  it('hands the surface to one shape while open and takes it back after', async () => {
    const wrap = el.querySelector('.wrap')!;
    await open();
    await settle(60);
    // jsdom lays nothing out, so nothing is drawn; the elements that draw it are there, and go.
    expect(el.querySelector('.skin')).not.toBeNull();
    item('New').click();
    await closed();
    expect(el.querySelector('.skin')).toBeNull();
    expect(wrap.classList.contains('lifted')).toBe(false);
  });

  it('moves between choices with the arrow keys, Home and End', async () => {
    await open();
    key('ArrowDown'); expect(document.activeElement).toBe(options()[1]);
    key('ArrowDown'); expect(document.activeElement).toBe(options()[0]);
    key('ArrowUp'); expect(document.activeElement).toBe(options()[1]);
    key('Home'); expect(document.activeElement).toBe(options()[0]);
    key('End'); expect(document.activeElement).toBe(options()[1]);
  });

  it('reports a choice after closing, with focus back on the button', async () => {
    await open();
    options()[1].click();
    options()[0].click();
    await settle(60);
    expect(f.componentInstance.chosen).toEqual([{ item: 'new', action: 'album' }]);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(item('New'));
    expect(f.componentInstance.active()).toBe('feed');
    // The entry Back used is gone before the app hears of it.
    expect(window.history.state).toEqual({ page: 'here' });
    await closed();
    expect(menu()).toBeNull();
  });

  it('closes on a second press and on Escape, focus back on the button', async () => {
    await open();
    item('New').click();
    await settle();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(item('New'));
    await open();
    key('Escape');
    await settle();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(item('New'));
    expect(f.componentInstance.chosen).toEqual([]);
  });

  it('closes on Tab and lets it move on from the button', async () => {
    await open();
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(item('New'));
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('a press outside closes it and does nothing else; the next one counts', async () => {
    await open();
    let clicks = 0;
    const other = el.querySelector('#other')!;
    other.addEventListener('click', () => clicks++);
    expect(press(other).defaultPrevented).toBe(true);
    await settle();
    expect(isOpen()).toBe(false);
    expect(clicks).toBe(0);
    press(other);
    expect(clicks).toBe(1);
  });

  it('Back closes it and stays on the page', async () => {
    await open();
    await settle();
    expect(window.history.state).toEqual({ page: 'here', uiBack: 1 });
    window.history.back();
    await settle(60);
    expect(isOpen()).toBe(false);
    expect(window.location.hash).toBe('#here');
    window.history.back();
    await settle(60);
    expect(window.location.hash).toBe('#before');
  });

  it('another destination pressed while open closes it and goes there', async () => {
    await open();
    item('Me').click();
    await settle();
    expect(isOpen()).toBe(false);
    expect(f.componentInstance.active()).toBe('me');
  });

  it('turns round half way: pressed again while closing, it opens again', async () => {
    await open();
    await settle(60);
    item('New').click();
    await settle(20);
    expect(menu()).not.toBeNull();
    item('New').click();
    await settle(400);
    expect(isOpen()).toBe(true);
    expect(menu()!.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(options()[0]);
  });

  it('goes away with its item', async () => {
    await open();
    f.componentInstance.items.update((all) => all.filter((i) => i.value !== 'new'));
    await settle(60);
    expect(menu()).toBeNull();
    f.componentInstance.items.update((all) => [...all, { label: 'New', value: 'new', actions: [{ label: 'Event', value: 'event' }] }]);
    await settle();
    expect(isOpen()).toBe(false);
    expect(menu()).toBeNull();
  });

  it('floating is a class on the host, and off by default', async () => {
    const nav = el.querySelector('ui-bottom-nav')!;
    expect(nav.classList.contains('floating')).toBe(false);
    f.componentInstance.floating.set(true);
    await settle();
    expect(nav.classList.contains('floating')).toBe(true);
  });
});
