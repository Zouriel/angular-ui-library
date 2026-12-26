import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { UiChatPanel, UiChatWidget } from './public-api';

@Component({
  imports: [UiChatWidget, UiChatPanel],
  template: `
    <ui-chat-widget title="Helper" chatLabel="Talk" [(open)]="open" [(tab)]="tab" [preview]="preview()" [previewDuration]="0">
      <p class="message">Hello</p>
      <div chat-quick-actions><button id="quick" type="button">Quick</button></div>
      <div chat-footer><textarea id="message"></textarea></div>
      @if (pictures()) {
        <ui-chat-panel [value]="'pictures'" label="Pictures" [badge]="badge()" badgeLabel="2 new" [busy]="busy()">
          <p class="picture">A picture</p>
          <div panel-footer><input id="words" /></div>
        </ui-chat-panel>
      }
      @if (notes()) {
        <ui-chat-panel value="notes" label="Notes"><p>A note</p></ui-chat-panel>
      }
    </ui-chat-widget>
  `,
})
class Host {
  readonly open = signal(true);
  readonly tab = signal('chat');
  readonly pictures = signal(true);
  readonly notes = signal(false);
  readonly badge = signal<number | null>(2);
  readonly busy = signal(false);
  readonly preview = signal<string | null>(null);
}

let fixture: ComponentFixture<Host>;
const create = async (set: (host: Host) => void = () => undefined) => {
  fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  set(fixture.componentInstance);
  await settle();
  return fixture.componentInstance;
};
const settle = async () => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  await Promise.resolve();
};
const $ = <T extends HTMLElement>(selector: string) => (fixture.nativeElement as HTMLElement).querySelector<T>(selector)!;
const tabs = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role=tab]'));
const chat = () => $('.chat');
const pictures = () => $('ui-chat-panel');
const key = (el: HTMLElement, name: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

afterEach(() => fixture?.nativeElement.remove());

describe('ui-chat-widget tabs', () => {
  it('has no strip and no tab roles without a panel', async () => {
    await create((h) => h.pictures.set(false));
    expect($('[role=tablist]')).toBeNull();
    expect(chat().hasAttribute('role')).toBe(false);
    expect(chat().hasAttribute('inert')).toBe(false);
    expect($('.log .message')).not.toBeNull();
    expect($('footer #message')).not.toBeNull();
  });

  it('shows a tab for the chat and one for each panel, tied to what they open', async () => {
    const host = await create((h) => h.notes.set(true));
    expect(tabs().map((t) => t.querySelector('.tab__label')!.textContent)).toEqual(['Talk', 'Pictures', 'Notes']);
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs()[0].getAttribute('aria-controls')).toBe(chat().id);
    expect(tabs()[1].getAttribute('aria-controls')).toBe(pictures().id);
    expect(chat().getAttribute('role')).toBe('tabpanel');
    expect(pictures().getAttribute('role')).toBe('tabpanel');
    expect(pictures().getAttribute('aria-label')).toBe('Pictures');
    expect(pictures().querySelector('[role=log], [aria-live]')).toBeNull();
    expect(pictures().querySelector('.body .picture')).not.toBeNull();
    expect(pictures().querySelector('footer #words')).not.toBeNull();

    tabs()[1].click();
    await settle();
    expect(host.tab()).toBe('pictures');
    expect(pictures().hasAttribute('inert')).toBe(false);
    expect(chat().hasAttribute('inert')).toBe(true);
    expect(chat().classList).toContain('away');
    expect(host.open()).toBe(true);
  });

  it('keeps every tab in the page, with what was typed, and only draws a panel once it is opened', async () => {
    const host = await create();
    expect(pictures().classList).toContain('unopened');
    $<HTMLTextAreaElement>('#message').value = 'half a sentence';
    const [message, words] = [$('#message'), $('#words')];
    host.tab.set('pictures');
    await settle();
    expect(pictures().classList).not.toContain('unopened');
    expect($('#message')).toBe(message);
    host.tab.set('chat');
    await settle();
    expect(pictures().classList).not.toContain('unopened');
    expect(pictures().classList).toContain('away');
    expect($('#words')).toBe(words);
    expect($<HTMLTextAreaElement>('#message').value).toBe('half a sentence');
  });

  it('moves with the arrows, Home and End, the focus staying on the strip', async () => {
    const host = await create((h) => h.notes.set(true));
    tabs()[0].focus();
    key(tabs()[0], 'ArrowRight');
    await settle();
    expect(host.tab()).toBe('pictures');
    expect(document.activeElement).toBe(tabs()[1]);
    key(tabs()[1], 'End');
    await settle();
    expect(host.tab()).toBe('notes');
    key(tabs()[2], 'ArrowRight');
    await settle();
    expect(host.tab()).toBe('chat');
    expect(document.activeElement).toBe(tabs()[0]);
  });

  it('says its badge and that it is working', async () => {
    const host = await create();
    const spoken = () => Array.from(tabs()[1].querySelectorAll('.tab__sr')).map((e) => e.textContent);
    expect(tabs()[1].querySelector('.tab__badge')!.textContent).toBe('2');
    expect(spoken()).toEqual(['2 new']);
    expect(tabs()[1].querySelector('.tab__busy')).toBeNull();
    host.busy.set(true);
    host.badge.set(null);
    await settle();
    expect(tabs()[1].querySelector('.tab__badge')).toBeNull();
    expect(tabs()[1].querySelector('.tab__busy')!.getAttribute('aria-hidden')).toBe('true');
    expect(spoken()).toEqual(['Working']);
  });

  it('goes back to the chat when the open panel is taken out, not when another one is', async () => {
    const host = await create((h) => h.notes.set(true));
    host.tab.set('pictures');
    await settle();
    host.notes.set(false);
    await settle();
    expect(host.tab()).toBe('pictures');
    $('#words').focus();
    host.pictures.set(false);
    await settle();
    expect(host.tab()).toBe('chat');
    expect(chat().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe($('.log'));
    host.pictures.set(true);
    await settle();
    expect(host.tab()).toBe('chat');
  });

  it('shows the chat until the panel it is told to open is there', async () => {
    const host = await create((h) => {
      h.pictures.set(false);
      h.tab.set('pictures');
    });
    expect(chat().hasAttribute('inert')).toBe(false);
    host.pictures.set(true);
    await settle();
    expect(host.tab()).toBe('pictures');
    expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
  });

  it('keeps the focus in the chat when the app opens another tab, and gives it back', async () => {
    const host = await create();
    $('#message').focus();
    host.tab.set('pictures');
    await settle();
    expect(document.activeElement).toBe(pictures().querySelector('.body'));
    $('#words').focus();
    host.tab.set('chat');
    await settle();
    expect(document.activeElement).toBe($('#message'));
    host.tab.set('pictures');
    await settle();
    expect(document.activeElement).toBe($('#words'));
  });

  it('leaves the focus alone when it is elsewhere on the page', async () => {
    const host = await create();
    const outside = document.createElement('input');
    document.body.append(outside);
    outside.focus();
    host.tab.set('pictures');
    await settle();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('opens on the last tab from the launcher and on the chat from the preview', async () => {
    const host = await create((h) => h.tab.set('pictures'));
    $('.panel .icon').click();
    await settle();
    $('.launcher').click();
    await settle();
    expect(host.open()).toBe(true);
    expect(host.tab()).toBe('pictures');
    $('.panel .icon').click();
    host.preview.set('Your page is ready');
    await settle();
    $('.preview-open').click();
    await settle();
    expect(host.open()).toBe(true);
    expect(host.tab()).toBe('chat');
  });

  it('on a phone the panel lies within the host, which the keyboard shortens, with a draggable launcher too', () => {
    const css = (UiChatWidget as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('\n').replace(/\[_ng(host|content)-[^\]]*\]/g, '').replace(/\s+/g, ' ');
    const phone = css.slice(css.lastIndexOf('@media (max-width: 600px)') < 0 ? css.lastIndexOf('@media(max-width:600px)') : css.lastIndexOf('@media (max-width: 600px)'));
    expect(phone).toMatch(/\.open\.drag-mode ?\.panel ?\{ ?position: ?absolute/);
  });

  it('fits what the phone keyboard leaves to see, and not a pinch or the browser bars', async () => {
    const real = Object.getOwnPropertyDescriptor(window, 'visualViewport');
    const vv = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: vv });
    try {
      await create();
      const widget = $('ui-chat-widget');
      const resize = async (to: Partial<typeof vv>) => {
        Object.assign(vv, to);
        vv.dispatchEvent(new Event('resize'));
        await settle();
      };
      await resize({ height: window.innerHeight - 60 });
      expect(widget.classList).not.toContain('keyboard');
      await resize({ height: window.innerHeight - 300, scale: 2 });
      expect(widget.classList).not.toContain('keyboard');
      await resize({ scale: 1, offsetTop: 40 });
      expect(widget.classList).toContain('keyboard');
      expect(widget.style.getPropertyValue('--ui-chat-view-top')).toBe('40px');
      expect(widget.style.getPropertyValue('--ui-chat-view-height')).toBe(`${window.innerHeight - 300}px`);
      expect(widget.style.getPropertyValue('--ui-chat-safe-bottom')).toBe('0px');
      await resize({ height: window.innerHeight, offsetTop: 0 });
      expect(widget.classList).not.toContain('keyboard');
      expect(widget.style.getPropertyValue('--ui-chat-safe-bottom')).toBe('');
    } finally {
      if (real) Object.defineProperty(window, 'visualViewport', real);
      else delete (window as { visualViewport?: unknown }).visualViewport;
    }
  });
});
