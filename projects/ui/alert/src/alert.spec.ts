import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiAlert, type UiAlertAppearance, type UiAlertTone } from './alert';

@Component({
  imports: [UiAlert],
  template: `<ui-alert [appearance]="appearance()" [tone]="tone()" heading="Flood warning">Avoid low roads.
    @if (action()) { <a alert-action id="more" href="/alerts">More</a> }</ui-alert>`,
})
class Host {
  appearance = signal<UiAlertAppearance>('banner');
  tone = signal<UiAlertTone>('danger');
  action = signal(true);
}

const stylesOf = () =>
  ((UiAlert as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ');

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-alert appearance="banner"', () => {
  it('marks the strip as a banner, keeps role="alert" for danger and puts the action link at the end', () => {
    const { el } = setup();
    const alert = el.querySelector('.ui-alert')!;
    expect(alert.getAttribute('data-appearance')).toBe('banner');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.querySelector('.title')!.textContent).toBe('Flood warning');
    expect(alert.lastElementChild!.classList.contains('action')).toBe(true);
    expect(alert.querySelector('.action #more')).not.toBeNull();
  });

  it('uses role="status" for info, and leaves the action slot empty without a link', () => {
    const { el } = setup((h) => {
      h.tone.set('info');
      h.action.set(false);
    });
    expect(el.querySelector('.ui-alert')!.getAttribute('role')).toBe('status');
    expect(el.querySelector('.action')!.children.length).toBe(0);
    expect(stylesOf()).toContain('.action:empty { display: none; }');
  });

  it('is full width with no radius, a hairline below, content held to the page width with logical padding (RTL mirrors)', () => {
    const css = stylesOf();
    expect(css).toMatch(/\.ui-alert\[data-appearance=("?)banner\1\] \{ border: 0; border-radius: 0; border-block-end: 1px solid var\(--ui-alert-banner-rule\);/);
    expect(css).toContain('padding-inline: max(var(--ui-page-gutter), calc((100% - var(--ui-page-max-width)) / 2));');
  });

  it('takes every tone from tokens (soft fill, tone-mixed text), no fixed colours', () => {
    const css = stylesOf();
    for (const tone of ['success', 'warning', 'danger']) {
      expect(css).toMatch(new RegExp(`data-tone=("?)${tone}\\1\\] \\{ --ui-alert-banner-tone: var\\(--ui-color-${tone}\\); --ui-alert-banner-fill: var\\(--ui-color-${tone}-subtle\\); \\}`));
    }
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it('puts the action under the text on phones, lined up with the text, not under the icon at the edge', () => {
    const phone = stylesOf().split('@media (max-width: 40rem)')[1] ?? '';
    expect(phone).toMatch(/^ \{ \.ui-alert\[data-appearance=("?)banner\1\] \{ display: grid; grid-template-columns: auto minmax\(0, 1fr\);/);
    expect(phone).toMatch(/banner"?\] \.content \{ grid-area: 1 \/ 2; \}/);
    expect(phone).toMatch(/banner"?\] \.action \{ grid-area: 2 \/ 2; justify-self: start; \}/);
  });

  it('keeps the action link at least 24px tall', () => {
    expect(stylesOf()).toMatch(/banner"?\] \.action [^{]*a \{ display: inline-flex; align-items: center; min-block-size: 24px; \}/);
  });

  it('runs the heading into the text on one line', () => {
    expect(stylesOf()).toMatch(/banner"?\] \.title \{ display: inline;/);
  });

  it('leaves the outline and soft appearances as they were', () => {
    const { el } = setup((h) => h.appearance.set('soft'));
    expect(el.querySelector('.ui-alert')!.getAttribute('data-appearance')).toBe('soft');
    expect(stylesOf()).toMatch(/\.ui-alert\[data-appearance=("?)soft\1\] \{ border-color: transparent;/);
  });
});

describe('ui-alert accent', () => {
  it('draws the tone accent as a straight bar over the start border, not a thick border that bends round the corners', () => {
    const css = stylesOf();
    expect(css).not.toContain('border-inline-start-width');
    expect(css).toMatch(/\.ui-alert::before \{ content: [^;]+; position: absolute; inset-block: -1px; inset-inline-start: -1px; width: 3px; background: var\(--ui-alert-accent\);/);
    for (const tone of ['info', 'success', 'warning', 'danger']) {
      expect(css).toMatch(new RegExp(`data-tone=("?)${tone}\\1\\] \\{ --ui-alert-accent: var\\(--ui-color-${tone}\\); \\}`));
    }
    expect(css).toMatch(/data-appearance=("?)soft\1\], \[data-appearance=("?)banner\2\]\)::before \{ content: none; \}/);
  });
});
