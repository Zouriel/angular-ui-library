import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import CheckmarkCircle02Icon from '@hugeicons/core-free-icons/CheckmarkCircle02Icon';
import { UiTimeline } from './timeline';

describe('UiTimeline icons', () => {
  it('shows a dot by default, a drawn icon for a HugeIcons icon, and text for a string icon', () => {
    const fixture = TestBed.createComponent(UiTimeline);
    fixture.componentRef.setInput('items', [
      { title: 'Created' },
      { title: 'Shipped', icon: CheckmarkCircle02Icon, tone: 'success' },
      { title: 'Step', icon: '3' },
    ]);
    fixture.detectChanges();
    const marks = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.mark')];
    expect(marks[0].querySelector('.dot')).not.toBeNull();
    expect(marks[1].querySelector('.badge svg')).not.toBeNull();
    expect(marks[1].querySelector('.badge')?.getAttribute('data-tone')).toBe('success');
    expect(marks[2].querySelector('.badge svg')).toBeNull();
    expect(marks[2].querySelector('.badge')?.textContent?.trim()).toBe('3');
  });
});

describe('UiTimeline states', () => {
  it('marks the current step for screen readers and the upcoming ones as such; no state stays as before', () => {
    const fixture = TestBed.createComponent(UiTimeline);
    fixture.componentRef.setInput('items', [
      { title: 'Requested', state: 'done' },
      { title: 'Nurse on the way', state: 'current' },
      { title: 'Visit', state: 'upcoming' },
      { title: 'Plain' },
    ]);
    fixture.detectChanges();
    const events = [...(fixture.nativeElement as HTMLElement).querySelectorAll('li.event')];
    expect(events.map((e) => e.getAttribute('aria-current'))).toEqual([null, 'step', null, null]);
    expect(events.map((e) => e.getAttribute('data-state'))).toEqual(['done', 'current', 'upcoming', null]);
  });
});

describe('UiTimeline eyebrow', () => {
  it('shows the eyebrow above the title, isolated left-to-right, only on items that have one', () => {
    const fixture = TestBed.createComponent(UiTimeline);
    fixture.componentRef.setInput('items', [{ title: 'A base on the island', eyebrow: '1941' }, { title: 'No year' }]);
    fixture.detectChanges();
    const events = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.event')];
    const eyebrow = events[0].querySelector('.body > .eyebrow');
    expect(eyebrow?.textContent?.trim()).toBe('1941');
    expect(eyebrow?.querySelector('bdi')?.getAttribute('dir')).toBe('ltr');
    expect(eyebrow?.nextElementSibling?.classList.contains('row')).toBe(true);
    expect(events[1].querySelector('.eyebrow')).toBeNull();
  });
});

describe('UiTimeline size', () => {
  const css = () => ((UiTimeline as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');

  it('lg: marks the host and grows the numbered markers to 36px with headline titles and body-size text', () => {
    const fixture = TestBed.createComponent(UiTimeline);
    fixture.componentRef.setInput('items', [{ title: 'You answer', description: 'It takes a few minutes.', icon: '1' }]);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-size')).toBeNull();
    fixture.componentRef.setInput('size', 'lg');
    fixture.detectChanges();
    expect(host.getAttribute('data-size')).toBe('lg');
    const styles = css();
    expect(styles).toMatch(/\[data-size="lg"\][^{]*\.ui-timeline[^{]*:has\(\.badge\)\s*\{\s*--ui-tl-mark: 36px;/);
    expect(styles).toMatch(/\[data-size="lg"\][^{]*\.badge[^{]*\{[^}]*width: 36px;[^}]*height: 36px;[^}]*font-size: var\(--ui-font-size-md\);/);
    expect(styles).toMatch(/\[data-size="lg"\][^{]*\.title[^{]*\{[^}]*font-family: var\(--ui-font-display\);[^}]*font-size: var\(--ui-font-size-lg\);/);
    expect(styles).toMatch(/\[data-size="lg"\][^{]*\.desc[^{]*\{[^}]*font-size: var\(--ui-font-size-md\);/);
  });
});
