import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiLtr } from './ltr';

@Component({
  imports: [UiLtr],
  template: `<p dir="rtl">ރިފަރެންސް <span uiLtr id="ref">LR-2026-0042</span> <span id="plain">x</span></p>`,
})
class Host {}

describe('UiLtr', () => {
  it('isolates its element left-to-right inside RTL text and leaves others alone', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const ref = el.querySelector<HTMLElement>('#ref')!;
    expect(ref.getAttribute('dir')).toBe('ltr');
    expect(ref.style.unicodeBidi).toBe('isolate');
    expect(el.querySelector('#plain')!.hasAttribute('dir')).toBe(false);
  });
});
