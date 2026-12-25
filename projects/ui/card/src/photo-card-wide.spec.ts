import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiPhotoCard } from './photo-card';

@Component({
  imports: [UiPhotoCard],
  template: `
    <ui-photo-card size="wide" [href]="href()" [src]="src()" title="Our wedding" description="by Studio Reef · 312 photos"
      [badge]="badge()" [label]="label()" [pending]="pending()" [position]="{ x: 20, y: 75 }" (activate)="hit($event)" />
  `,
})
class Host {
  href = signal<string | null>(null);
  src = signal<string | null>('/a.jpg');
  badge = signal<string | null>('Not shown to guests');
  label = signal<string | null>(null);
  pending = signal(false);
  hits = 0;
  hit(e: MouseEvent) {
    this.hits++;
    e.preventDefault();
  }
}

const css = ((UiPhotoCard as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
  .join('\n').replace(/\[_ng(content|host)-%COMP%\]/g, '').replace(/\s+/g, ' ').replace(/"/g, '');

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  return { f, h: f.componentInstance, el: f.nativeElement as HTMLElement };
}

describe('ui-photo-card size="wide"', () => {
  it('without href is one button named by its own words, and activates', () => {
    const { h, el } = setup();
    const b = el.querySelector('button.card') as HTMLButtonElement;
    expect(el.querySelectorAll('a, button')).toHaveLength(1);
    expect(b.type).toBe('button');
    expect(b.hasAttribute('aria-label')).toBe(false);
    expect(b.textContent).toContain('Our wedding');
    expect(b.textContent).toContain('by Studio Reef · 312 photos');
    expect(b.querySelector('ui-badge')!.textContent).toBe('Not shown to guests');
    b.click();
    expect(h.hits).toBe(1);
  });

  it('with href is a link whose click a router can take', () => {
    const { h, el } = setup((x) => x.href.set('/album/1'));
    const a = el.querySelector('a.card') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('/album/1');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    a.dispatchEvent(click);
    expect(h.hits).toBe(1);
    expect(click.defaultPrevented).toBe(true);
  });

  it('crops around the focal point, and label replaces the name', () => {
    const { el } = setup((x) => x.label.set('Our wedding, open the album'));
    expect(el.querySelector('img')!.style.objectPosition).toBe('20% 75%');
    expect(el.querySelector('button')!.getAttribute('aria-label')).toBe('Our wedding, open the album');
  });

  it('is a plain band without a picture or when it fails, and tries again when src changes', () => {
    const { f, h, el } = setup();
    const card = () => el.querySelector('.card')!;
    expect(card().classList).not.toContain('bare');
    el.querySelector('img')!.dispatchEvent(new Event('error'));
    f.detectChanges();
    expect(el.querySelector('img')).toBeNull();
    expect(card().classList).toContain('bare');
    h.src.set('/b.jpg');
    f.detectChanges();
    expect(el.querySelector('img')!.getAttribute('src')).toBe('/b.jpg');
    expect(card().classList).not.toContain('bare');
    h.src.set(null);
    f.detectChanges();
    expect(card().classList).toContain('bare');
  });

  it('pending: a named status in the same shape with nothing to press', () => {
    const { el } = setup((x) => x.pending.set(true));
    expect(el.querySelectorAll('a, button, img')).toHaveLength(0);
    expect(el.querySelector('[role=status]')!.getAttribute('aria-label')).toBe('Loading');
    expect(el.querySelector('ui-skeleton')).not.toBeNull();
  });

  it('takes its shape from its own width, grows with its text, and scrims the words themselves', () => {
    expect(css).toContain('[data-size=wide][data-layout=overlay] { container-type: inline-size; width: 100%; }');
    expect(css).toContain('display: grid; height: auto; min-height: auto; aspect-ratio: 3 / 2; overflow: clip;');
    expect(css).toMatch(/@container \(min-width: 40rem\) \{[^}]*:not\(\.bare\) \{ aspect-ratio: 21 \/ 9; max-height: 400px; \}/);
    expect(css).toMatch(/\.bottom \{ gap: [^}]*transparent 0, color-mix\(in srgb, var\(--ui-media-scrim\) 60%, transparent\) var\(--ui-space-8\)/);
    const { el } = setup();
    expect(el.querySelector('.shade')).toBeNull();
  });
});
