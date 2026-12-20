import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { UiToggleButton } from './toggle-button';
import { UiSplitButton } from './split-button';
import { UiIconButton } from './icon-button';
import { UiButton } from './button';
import { UiFab } from './fab';
import { UiDropdownButton } from '../../dropdown-button/src/dropdown-button';
import { UiSegmented } from './segmented';

@Component({
  imports: [ReactiveFormsModule, UiToggleButton, UiSplitButton, UiFab, UiDropdownButton, UiSegmented],
  template: `
    <form (submit)="$event.preventDefault(); submits = submits + 1">
      <ui-toggle-button [(pressed)]="bold">Bold</ui-toggle-button>
      <ui-split-button>Save</ui-split-button>
      <ui-fab label="New">+</ui-fab>
      <ui-dropdown-button [items]="[]">Actions</ui-dropdown-button>
    </form>
    <ui-segmented [options]="options" [formControl]="mode" />
  `,
})
class Host {
  bold = signal(false);
  submits = 0;
  options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
  mode = new FormControl<string | null>('a');
}

describe('button components inside a form', () => {
  it('never submit the form they sit in', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const buttons = Array.from(f.nativeElement.querySelectorAll('form button')) as HTMLButtonElement[];
    expect(buttons.length).toBe(5);
    for (const b of buttons) expect(b.type).toBe('button');
    for (const b of buttons) b.click();
    expect(f.componentInstance.submits).toBe(0);
    expect(f.componentInstance.bold()).toBe(true);
  });
});

describe('UiSegmented as a form control', () => {
  it('follows the control value, disabled state and touched state', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const opts = () => Array.from(f.nativeElement.querySelectorAll('ui-segmented [role=radio]')) as HTMLButtonElement[];
    expect(opts()[0].getAttribute('aria-checked')).toBe('true');

    opts()[1].click();
    expect(f.componentInstance.mode.value).toBe('b');
    opts()[1].dispatchEvent(new FocusEvent('blur'));
    expect(f.componentInstance.mode.touched).toBe(true);

    f.componentInstance.mode.disable();
    await f.whenStable();
    expect(opts().every((o) => o.disabled)).toBe(true);
    f.componentInstance.mode.enable();
    await f.whenStable();
    expect(opts().some((o) => o.disabled)).toBe(false);
  });
});

describe('button radius token', () => {
  it('reads --ui-button-radius across button, icon-button, split-button and dropdown-button while keeping brand pill', () => {
    for (const cmp of [UiButton, UiIconButton, UiSplitButton, UiDropdownButton]) {
      const s = ((cmp as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
      expect(s).toContain('var(--ui-button-radius)');
    }
    const btnStyles = ((UiButton as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(btnStyles).toMatch(/\.ui-btn\[data-variant=["']?brand["']?\][^{]*\{[^}]*var\(--ui-radius-pill\)/);
  });
});

@Component({
  imports: [UiButton],
  template: `<ui-button shape="circle" variant="outline" ariaLabel="Search">S</ui-button><ui-button shape="circle" href="/x">L</ui-button>`,
})
class CircleHost {}

describe('ui-button shape="circle"', () => {
  it('is round and as wide as it is tall, as a button and as a link', () => {
    const fx = TestBed.createComponent(CircleHost);
    fx.detectChanges();
    const btns = [...(fx.nativeElement as HTMLElement).querySelectorAll('.ui-btn')];
    expect(btns).toHaveLength(2);
    for (const b of btns) expect(b.classList).toContain('circle');
    const css = ((UiButton as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/\.ui-btn\.circle[^{]*\{[^}]*border-radius: var\(--[^)]*ui-radius-pill\);[^}]*min-width: var\(--[^)]*ui-size-md\);/);
    expect(css).toMatch(/\.ui-btn\.circle\[data-size=["']?sm["']?\][^{]*\{\s*min-width: var\(--[^)]*ui-size-sm\)/);
  });
});


@Component({
  imports: [UiButton],
  template: `<div data-portal="x" style="--ui-portal-color: rgb(91, 75, 154); --ui-portal-color-contrast: rgb(255, 255, 255)"><ui-button variant="portal">Have your say</ui-button></div>`,
})
class PortalHost {}

describe('button variant="portal"', () => {
  it('fills with --ui-portal-color and writes in --ui-portal-color-contrast, hovering from the same pair', () => {
    const f = TestBed.createComponent(PortalHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const btn = el.querySelector('.ui-btn') as HTMLElement;
    expect(btn.getAttribute('data-variant')).toBe('portal');
    const css = ((UiButton as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\s+/g, ' ');
    expect(css).toContain('background: var(--ui-portal-color); color: var(--ui-portal-color-contrast);');
    expect(css).toContain('background: color-mix(in srgb, var(--ui-portal-color) 88%, var(--ui-portal-color-contrast));');
    el.remove();
  });
});
