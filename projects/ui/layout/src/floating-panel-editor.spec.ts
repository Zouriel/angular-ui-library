import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { UiFloatingPanel } from './floating-panel';
import { UiPanelSection } from './panel-section';

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

@Component({
  imports: [UiFloatingPanel, UiPanelSection],
  template: `
    <div style="position: relative">
      <ui-floating-panel class="p" [placement]="placement()" heading="Properties" closable collapsible resizable [margin]="12" [insets]="{ top: 56 }"
        [(size)]="size" [(collapsed)]="collapsed" [minSize]="220" [maxSize]="400" (closed)="closes = closes + 1" (resizeEnd)="ends.push($event)">
        <button panel-actions class="mine">Add</button>
        <ui-panel-section title="Fill" tip="Colour inside the shape" titleCase="sentence">Body</ui-panel-section>
        <span panel-footer>Foot</span>
      </ui-floating-panel>
      <ui-floating-panel class="named" heading="Layer"><b panel-title>Rose</b>Body</ui-floating-panel>
      <ui-floating-panel class="plain">Card</ui-floating-panel>
    </div>`,
})
class Host {
  readonly placement = signal<'left' | 'right' | 'top' | 'bottom'>('right');
  readonly size = signal<number | null>(300);
  readonly collapsed = signal(false);
  closes = 0;
  readonly ends: number[] = [];
}

describe('ui-floating-panel as an editor panel (0.132.0)', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: Host;
  const q = (s: string) => fixture.nativeElement.querySelector(s) as HTMLElement;
  const button = (name: string) => q(`.p button[aria-label="${name}"]`) as HTMLButtonElement;
  const press = (kind: string, x: number, on: EventTarget = window) => {
    on.dispatchEvent(Object.assign(new Event(kind, { bubbles: true, cancelable: true }), { pointerId: 1, button: 0, clientX: x, clientY: x }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('its heading names the region; close is the app\'s to act on', () => {
    expect(q('.p').getAttribute('role')).toBe('region');
    expect(q('.p').getAttribute('aria-label')).toBe('Properties');
    expect(q('.p h2').textContent).toBe('Properties');
    button('Close').click();
    expect(host.closes).toBe(1);
    expect(q('.p')).not.toBeNull();
  });

  it('content in place of the title leaves the name', () => {
    expect(q('.named .title').textContent).toBe('Rose');
    expect(q('.named h2')).toBeNull();
    expect(q('.named').getAttribute('aria-label')).toBe('Layer');
  });

  it('folds to its header and opens again, two-way', () => {
    button('Collapse').click();
    fixture.detectChanges();
    expect(host.collapsed()).toBe(true);
    expect(q('.p .content').hasAttribute('hidden')).toBe(true);
    expect(q('.p ui-resize-handle')).toBeNull();
    button('Expand').click();
    fixture.detectChanges();
    expect(q('.p .content').hasAttribute('hidden')).toBe(false);
  });

  it('resizes from the edge that faces the content, within its limits, reporting once at the end', () => {
    const handle = () => q('.p ui-resize-handle');
    expect(handle().getAttribute('data-edge')).toBe('left');
    press('pointerdown', 700, handle());
    press('pointermove', 660);
    expect(host.size()).toBe(340);
    expect(q('.p').style.width).toBe('340px');
    press('pointermove', 100);
    expect(host.size()).toBe(400);
    press('pointerup', 100);
    expect(host.ends).toEqual([400]);
    for (const [placement, edge] of [['left', 'right'], ['top', 'bottom'], ['bottom', 'top']] as const) {
      host.placement.set(placement);
      fixture.detectChanges();
      expect(handle().getAttribute('data-edge')).toBe(edge);
    }
    expect(q('.p').style.height).toBe('400px');
    expect(q('.p').style.width).toBe('');
  });

  it('margin and insets are its own; a plain card gets none of it', () => {
    expect(q('.p').style.getPropertyValue('--_fp-margin')).toBe('12px');
    expect(q('.p').style.getPropertyValue('--_fp-top')).toBe('56px');
    expect(q('.plain').classList.contains('framed')).toBe(false);
    expect(q('.plain').querySelector('.head')).toBeNull();
    expect(q('.plain').hasAttribute('role')).toBe(false);
    expect(q('.plain').getAttribute('style') ?? '').not.toContain('--_fp');
  });

  it('a section explains itself behind a named ?, with its title as written', () => {
    expect(q('.tip').getAttribute('aria-label')).toBe('About Fill');
    expect(q('ui-panel-section').classList.contains('sentence')).toBe(true);
    q('.tip').dispatchEvent(new Event('focusin', { bubbles: true }));
    fixture.detectChanges();
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Colour inside the shape');
    q('.tip').dispatchEvent(new Event('focusout', { bubbles: true }));
  });
});
