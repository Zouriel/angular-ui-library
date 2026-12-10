import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiStringsService, provideUiStrings, uiStringsDv, defaultUiStrings } from '@zouriel/ui';
import { UiDatePipe } from './date-pipe';

@Component({
  imports: [UiDatePipe],
  template: `<span id="long">{{ value() | uiDate }}</span><span id="short">{{ value() | uiDate: true }}</span>`,
})
class Host {
  value = signal<string | Date | null>('2026-12-10');
}

function render() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, text: (id: string) => el.querySelector('#' + id)!.textContent };
}

describe('UiDatePipe', () => {
  it('formats ISO dates, date-times and Dates; empty or invalid input gives nothing', () => {
    const { fixture, text } = render();
    expect(text('long')).toBe('December 10, 2026');
    fixture.componentInstance.value.set('2026-03-01T08:30:00Z');
    fixture.detectChanges();
    expect(text('long')).toBe('March 1, 2026');
    fixture.componentInstance.value.set(new Date(2026, 6, 4));
    fixture.detectChanges();
    expect(text('long')).toBe('July 4, 2026');
    fixture.componentInstance.value.set(null);
    fixture.detectChanges();
    expect(text('long')).toBe('');
    fixture.componentInstance.value.set('not a date');
    fixture.detectChanges();
    expect(text('long')).toBe('');
  });

  it('uses the Dhivehi month names and follows a runtime language switch', () => {
    TestBed.configureTestingModule({ providers: [provideUiStrings(uiStringsDv)] });
    const { fixture, text } = render();
    expect(text('long')).toContain('ޑިސެމްބަރު');
    expect(text('long')).toContain('2026');
    TestBed.inject(UiStringsService).set(defaultUiStrings);
    fixture.detectChanges();
    expect(text('long')).toBe('December 10, 2026');
  });
});
