import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiToggleButton } from './toggle-button';

const css = () =>
  ((UiToggleButton as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n').replace(/\[_ng(host|content)-%COMP%\]/g, '').replace(/["']/g, '').replace(/\s+/g, ' ');

@Component({
  imports: [UiToggleButton],
  template: `<ui-toggle-button [appearance]="appearance()" [shape]="shape()" [(pressed)]="on">Beaches</ui-toggle-button>`,
})
class Host {
  appearance = signal<'solid' | 'outline'>('solid');
  shape = signal<'default' | 'pill'>('default');
  on = true;
}

describe('ui-toggle-button outline chip', () => {
  it('is solid and square-ish by default, an outline pill chip when asked', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const button = (f.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('data-appearance')).toBe('solid');
    expect(button.getAttribute('data-shape')).toBe('default');
    f.componentInstance.appearance.set('outline');
    f.componentInstance.shape.set('pill');
    f.detectChanges();
    expect(button.getAttribute('data-appearance')).toBe('outline');
    expect(button.getAttribute('data-shape')).toBe('pill');
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps the surface with an accent ring when on, muted text when off', () => {
    const styles = css();
    expect(styles).toMatch(/\.ui-toggle\[data-appearance=outline\]\.pressed, [^{]*\{[^}]*background: var\(--ui-color-surface\);[^}]*border-color: var\(--ui-toggle-accent, var\(--ui-color-primary\)\)/);
    expect(styles).toMatch(/\.ui-toggle\[data-appearance=outline\] \{ color: var\(--ui-color-text-muted\)/);
    expect(styles).toMatch(/\.ui-toggle\[data-shape=pill\] \{ border-radius: 999px/);
  });
});
